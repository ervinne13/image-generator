const { Database } = require('node-sqlite3-wasm');
const path = require('path');

const DB_PATH = path.join(__dirname, '../../data/app.db');

function syncSleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function openDb(retries = 10, delayMs = 300) {
  for (let i = 0; i < retries; i++) {
    try {
      const db = new Database(DB_PATH);
      db.exec('PRAGMA busy_timeout = 5000');
      db.exec('PRAGMA foreign_keys = ON');
      return db;
    } catch (err) {
      if (i < retries - 1 && err.message?.includes('locked')) {
        syncSleep(delayMs);
        continue;
      }
      throw err;
    }
  }
}

const db = openDb();

module.exports = db;
