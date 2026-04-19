const session = require('express-session');
const db = require('../db');

const CLEANUP_INTERVAL = 15 * 60 * 1000;

class SQLiteStore extends session.Store {
  constructor() {
    super();
    setInterval(() => this._cleanup(), CLEANUP_INTERVAL).unref();
  }

  get(sid, cb) {
    try {
      const row = db.prepare('SELECT sess FROM sessions WHERE sid = ? AND expired > ?').get([sid, Date.now()]);
      cb(null, row ? JSON.parse(row.sess) : null);
    } catch (err) {
      cb(err);
    }
  }

  set(sid, session, cb) {
    try {
      const ttl = session.cookie?.maxAge ? session.cookie.maxAge : 86400000;
      const expired = Date.now() + ttl;
      db.prepare(
        `INSERT INTO sessions (sid, sess, expired) VALUES (?, ?, ?)
         ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expired = excluded.expired`
      ).run([sid, JSON.stringify(session), expired]);
      cb(null);
    } catch (err) {
      cb(err);
    }
  }

  destroy(sid, cb) {
    try {
      db.prepare('DELETE FROM sessions WHERE sid = ?').run([sid]);
      cb(null);
    } catch (err) {
      cb(err);
    }
  }

  _cleanup() {
    db.prepare('DELETE FROM sessions WHERE expired <= ?').run([Date.now()]);
  }
}

module.exports = SQLiteStore;
