const express = require('express');
const db = require('../db');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();
router.use(requireAuth);

router.get('/last-input', (req, res) => {
  const row = db
    .prepare('SELECT * FROM user_last_input WHERE user_id = ?')
    .get([req.session.userId]);
  res.json(row || null);
});

module.exports = router;
