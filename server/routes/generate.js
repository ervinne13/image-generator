const express = require('express');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const requireAuth = require('../middleware/requireAuth');
const { patchWorkflow } = require('../lib/workflowPatcher');
const { uploadImageToComfy, submitPrompt, getHistory } = require('../lib/comfy');

const router = express.Router();
router.use(requireAuth);

const DEFAULT_NEGATIVE_PROMPT =
  'text, blurry, low quality, overexposed, harsh shadows, extra fingers deformed hands, extra hands, bad anatomy, watermark, text, logo, cartoon, anime style plastic skin, oversharpened';

const UPLOADS_DIR = path.join(__dirname, '../../uploads');

function randomSeed() {
  return Math.floor(Math.random() * 999999999999999);
}

function resolveImagePath(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith('samples/')) {
    return path.join(__dirname, '../../', imagePath);
  }
  return path.join(UPLOADS_DIR, path.basename(imagePath));
}

function ensureProfileExists(userId, { name, prompt, negativePrompt, image1Path, image2Path, seedLocked, seedValue }) {
  const autoName = name || prompt.split(/\s+/).slice(0, 6).join(' ');

  const result = db
    .prepare(
      `INSERT INTO profiles (user_id, name, prompt, negative_prompt, image1_path, image2_path, seed_locked, seed_value)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run([
      userId,
      autoName,
      prompt,
      negativePrompt || null,
      image1Path || null,
      image2Path || null,
      seedLocked ? 1 : 0,
      seedValue || null,
    ]);

  return db.prepare('SELECT * FROM profiles WHERE id = ?').get([result.lastInsertRowid]);
}

// SSE clients: Map<userId, Set<res>>
const sseClients = new Map();

function broadcastToUser(userId, data) {
  const clients = sseClients.get(userId);
  if (!clients) return;
  const payload = `data: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    res.write(payload);
  }
}

router.get('/status', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const userId = req.session.userId;
  if (!sseClients.has(userId)) sseClients.set(userId, new Set());
  sseClients.get(userId).add(res);

  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);

  req.on('close', () => {
    sseClients.get(userId)?.delete(res);
  });
});

router.post('/', async (req, res) => {
  const {
    profileId,
    prompt,
    negativePrompt,
    image1Path,
    image2Path,
    seedLocked,
    seedValue,
    profileName,
  } = req.body;

  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  const userId = req.session.userId;

  let profile;
  if (profileId) {
    profile = db
      .prepare('SELECT * FROM profiles WHERE id = ? AND user_id = ?')
      .get([profileId, userId]);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
  } else {
    profile = ensureProfileExists(userId, {
      name: profileName,
      prompt,
      negativePrompt,
      image1Path,
      image2Path,
      seedLocked,
      seedValue,
    });
  }

  const seed = profile.seed_locked ? profile.seed_value : randomSeed();
  const finalNegative = negativePrompt || profile.negative_prompt || DEFAULT_NEGATIVE_PROMPT;
  const img1 = image1Path || profile.image1_path;
  const img2 = image2Path || profile.image2_path;

  db.prepare(
    `INSERT INTO user_last_input (user_id, prompt, negative_prompt, image1_path, image2_path, seed_locked, seed_value, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(user_id) DO UPDATE SET
       prompt = excluded.prompt, negative_prompt = excluded.negative_prompt,
       image1_path = excluded.image1_path, image2_path = excluded.image2_path,
       seed_locked = excluded.seed_locked, seed_value = excluded.seed_value,
       updated_at = CURRENT_TIMESTAMP`
  ).run([userId, prompt, finalNegative, img1, img2, seedLocked ? 1 : 0, seed]);

  let image1Name = null;
  let image2Name = null;

  try {
    if (img1) {
      const p = resolveImagePath(img1);
      if (p && fs.existsSync(p)) {
        const result = await uploadImageToComfy(p);
        image1Name = result.name;
      }
    }
    if (img2) {
      const p = resolveImagePath(img2);
      if (p && fs.existsSync(p)) {
        const result = await uploadImageToComfy(p);
        image2Name = result.name;
      }
    }
  } catch (err) {
    return res.status(502).json({ error: `Image upload to ComfyUI failed: ${err.message}` });
  }

  if (!image1Name) {
    return res.status(400).json({ error: 'At least one valid image is required' });
  }

  const workflow = patchWorkflow({
    prompt,
    negativePrompt: finalNegative,
    image1Name,
    image2Name,
    seed,
    profileId: profile.id,
  });

  let comfyResult;
  try {
    comfyResult = await submitPrompt(workflow);
  } catch (err) {
    return res.status(502).json({ error: `ComfyUI submission failed: ${err.message}` });
  }

  const runResult = db
    .prepare('INSERT INTO profile_runs (profile_id, prompt_id) VALUES (?, ?)')
    .run([profile.id, comfyResult.promptId]);

  const runId = runResult.lastInsertRowid;

  res.json({
    ok: true,
    promptId: comfyResult.promptId,
    clientId: comfyResult.clientId,
    profileId: profile.id,
    runId,
    seed,
  });

  watchComfyProgress({ promptId: comfyResult.promptId, clientId: comfyResult.clientId, userId, runId, profile });
});

function watchComfyProgress({ promptId, clientId, userId, runId, profile }) {
  const WebSocket = require('ws');
  const comfyHost = process.env.COMFY_HOST;
  const ws = new WebSocket(`ws://${comfyHost}/ws?clientId=${clientId}`);

  const timeout = setTimeout(() => {
    ws.close();
    broadcastToUser(userId, { type: 'timeout', promptId });
  }, 5 * 60 * 1000);

  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    const { type, data } = msg;

    if (type === 'progress') {
      broadcastToUser(userId, { type: 'progress', value: data.value, max: data.max, promptId });
    }

    if (type === 'executing' && data.node === null && data.prompt_id === promptId) {
      clearTimeout(timeout);
      ws.close();

      try {
        const history = await getHistory(promptId);
        const promptHistory = history[promptId];
        const outputFiles = [];

        if (promptHistory?.outputs) {
          for (const nodeOutput of Object.values(promptHistory.outputs)) {
            if (nodeOutput.images) {
              for (const img of nodeOutput.images) {
                outputFiles.push({ filename: img.filename, subfolder: img.subfolder, type: img.type });
              }
            }
          }
        }

        db.prepare('UPDATE profile_runs SET output_files = ? WHERE id = ?').run(
          [JSON.stringify(outputFiles), runId]
        );

        broadcastToUser(userId, { type: 'done', promptId, profileId: profile.id, runId, outputFiles });
      } catch (err) {
        broadcastToUser(userId, { type: 'error', promptId, message: err.message });
      }
    }

    if (type === 'execution_error') {
      clearTimeout(timeout);
      ws.close();
      broadcastToUser(userId, { type: 'error', promptId, message: data.exception_message });
    }
  });

  ws.on('error', (err) => {
    clearTimeout(timeout);
    broadcastToUser(userId, { type: 'error', promptId, message: err.message });
  });
}

module.exports = router;
