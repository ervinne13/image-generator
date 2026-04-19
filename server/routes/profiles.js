const express = require('express');
const db = require('../db');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const profiles = db
    .prepare('SELECT * FROM profiles WHERE user_id = ? ORDER BY updated_at DESC')
    .all([req.session.userId]);
  res.json(profiles);
});

router.get('/:id', (req, res) => {
  const profile = db
    .prepare('SELECT * FROM profiles WHERE id = ? AND user_id = ?')
    .get([req.params.id, req.session.userId]);
  if (!profile) return res.status(404).json({ error: 'Not found' });
  res.json(profile);
});

router.post('/', (req, res) => {
  const { name, prompt, negative_prompt, image1_path, image2_path, seed_locked, seed_value } =
    req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  const result = db
    .prepare(
      `INSERT INTO profiles (user_id, name, prompt, negative_prompt, image1_path, image2_path, seed_locked, seed_value)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run([
      req.session.userId,
      name,
      prompt || '',
      negative_prompt || null,
      image1_path || null,
      image2_path || null,
      seed_locked ? 1 : 0,
      seed_value || null,
    ]);

  const profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get([result.lastInsertRowid]);
  res.status(201).json(profile);
});

router.put('/:id', (req, res) => {
  const existing = db
    .prepare('SELECT * FROM profiles WHERE id = ? AND user_id = ?')
    .get([req.params.id, req.session.userId]);
  if (!existing) return res.status(404).json({ error: 'Not found' });

  const { name, prompt, negative_prompt, image1_path, image2_path, seed_locked, seed_value } =
    req.body;

  db.prepare(
    `UPDATE profiles
     SET name = ?, prompt = ?, negative_prompt = ?, image1_path = ?, image2_path = ?,
         seed_locked = ?, seed_value = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND user_id = ?`
  ).run([
    name ?? existing.name,
    prompt ?? existing.prompt,
    negative_prompt !== undefined ? negative_prompt : existing.negative_prompt,
    image1_path !== undefined ? image1_path : existing.image1_path,
    image2_path !== undefined ? image2_path : existing.image2_path,
    seed_locked !== undefined ? (seed_locked ? 1 : 0) : existing.seed_locked,
    seed_value !== undefined ? seed_value : existing.seed_value,
    req.params.id,
    req.session.userId,
  ]);

  res.json(db.prepare('SELECT * FROM profiles WHERE id = ?').get([req.params.id]));
});

router.delete('/:id', (req, res) => {
  const existing = db
    .prepare('SELECT id FROM profiles WHERE id = ? AND user_id = ?')
    .get([req.params.id, req.session.userId]);
  if (!existing) return res.status(404).json({ error: 'Not found' });

  db.prepare('DELETE FROM profiles WHERE id = ?').run([req.params.id]);
  res.json({ ok: true });
});

router.get('/:id/runs', (req, res) => {
  const profile = db
    .prepare('SELECT id FROM profiles WHERE id = ? AND user_id = ?')
    .get([req.params.id, req.session.userId]);
  if (!profile) return res.status(404).json({ error: 'Not found' });

  const runs = db
    .prepare('SELECT * FROM profile_runs WHERE profile_id = ? ORDER BY ran_at DESC')
    .all([req.params.id]);

  const parsed = runs.map((r) => ({
    ...r,
    output_files: r.output_files ? JSON.parse(r.output_files) : [],
  }));

  res.json(parsed);
});

module.exports = router;
