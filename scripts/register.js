require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const readline = require('readline');
const bcrypt = require('bcryptjs');

// Init DB (also runs schema)
const { initSchema, seedDefaultProfiles } = require('../server/db/init');
initSchema();

const db = require('../server/db');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((resolve) => rl.question(q, resolve));

async function main() {
  const username = (await ask('Username: ')).trim();
  if (!username) {
    console.error('Username cannot be empty.');
    process.exit(1);
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get([username]);
  if (existing) {
    console.error(`User "${username}" already exists.`);
    process.exit(1);
  }

  const password = (await ask('Password: ')).trim();
  if (password.length < 6) {
    console.error('Password must be at least 6 characters.');
    process.exit(1);
  }

  const password_hash = bcrypt.hashSync(password, 12);
  const result = db
    .prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)')
    .run([username, password_hash]);

  console.log(`User "${username}" created (id: ${result.lastInsertRowid}).`);

  seedDefaultProfiles(result.lastInsertRowid);
  console.log('Default profiles seeded.');

  rl.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
