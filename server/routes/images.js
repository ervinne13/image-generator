const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();
router.use(requireAuth);

const UPLOADS_DIR = path.join(__dirname, '../../uploads');

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(jpe?g|png|webp)$/i;
    if (!allowed.test(file.originalname)) {
      return cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
    cb(null, true);
  },
});

router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const result = db
    .prepare('INSERT INTO image_history (user_id, filename, original_name) VALUES (?, ?, ?)')
    .run([req.session.userId, req.file.filename, req.file.originalname]);

  res.json({
    id: result.lastInsertRowid,
    filename: req.file.filename,
    original_name: req.file.originalname,
    path: `/api/images/file/${req.file.filename}`,
  });
});

router.get('/history', (req, res) => {
  const history = db
    .prepare(
      'SELECT * FROM image_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
    )
    .all([req.session.userId]);
  res.json(history);
});

router.get('/file/:filename', (req, res) => {
  const filename = path.basename(req.params.filename);
  const filePath = path.join(UPLOADS_DIR, filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Not found' });
  res.sendFile(filePath);
});

// Proxy ComfyUI output images to avoid CORS
router.get('/output', (req, res) => {
  const { filename, subfolder, type } = req.query;
  const comfyHost = process.env.COMFY_HOST;
  const params = new URLSearchParams({ filename, subfolder: subfolder || '', type: type || 'output' });
  const url = `http://${comfyHost}/view?${params}`;

  const http = require('http');
  http.get(url, (comfyRes) => {
    res.setHeader('Content-Type', comfyRes.headers['content-type'] || 'image/png');
    comfyRes.pipe(res);
  }).on('error', () => res.status(502).json({ error: 'Failed to fetch from ComfyUI' }));
});

module.exports = router;
