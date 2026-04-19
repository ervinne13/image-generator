const express = require('express');
const db = require('../db');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();
router.use(requireAuth);

function requireSecret(req, res, next) {
  const secret = process.env.SECRET_FEATURES_USERNAME;
  if (!secret || req.session.username !== secret) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
}

router.get('/all-outputs', requireSecret, (req, res) => {
  const runs = db.prepare(`
    SELECT pr.id, pr.profile_id, pr.output_files, pr.ran_at,
           p.name AS profile_name,
           u.username
    FROM profile_runs pr
    JOIN profiles p ON p.id = pr.profile_id
    JOIN users u ON u.id = p.user_id
    WHERE pr.output_files IS NOT NULL
    ORDER BY pr.ran_at DESC
  `).all([]);

  const result = runs.flatMap((r) => {
    const files = JSON.parse(r.output_files || '[]');
    return files.map((f) => ({
      ...f,
      runId: r.id,
      profileId: r.profile_id,
      profileName: r.profile_name,
      username: r.username,
      ranAt: r.ran_at,
    }));
  });

  res.json(result);
});

module.exports = router;
