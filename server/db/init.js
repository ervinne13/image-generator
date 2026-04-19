const db = require('./index');

const DEFAULT_NEGATIVE_PROMPT =
  'text, blurry, low quality, overexposed, harsh shadows, extra fingers deformed hands, extra hands, bad anatomy, watermark, text, logo, cartoon, anime style plastic skin, oversharpened';

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      prompt TEXT NOT NULL DEFAULT '',
      negative_prompt TEXT,
      image1_path TEXT,
      image2_path TEXT,
      seed_locked INTEGER NOT NULL DEFAULT 0,
      seed_value INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS image_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      filename TEXT NOT NULL,
      original_name TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS profile_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL REFERENCES profiles(id),
      prompt_id TEXT,
      output_files TEXT,
      ran_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_last_input (
      user_id INTEGER PRIMARY KEY REFERENCES users(id),
      prompt TEXT,
      negative_prompt TEXT,
      image1_path TEXT,
      image2_path TEXT,
      seed_locked INTEGER DEFAULT 0,
      seed_value INTEGER,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS default_profiles_seeded (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      seeded_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessions (
      sid TEXT PRIMARY KEY,
      sess TEXT NOT NULL,
      expired INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS sessions_expired ON sessions(expired);
  `);

  // Fix seeded profiles that were saved with wrong .png extensions
  db.prepare(`UPDATE profiles SET image1_path = 'samples/base-body.jpeg' WHERE image1_path = 'samples/base-body.png'`).run([]);
  db.prepare(`UPDATE profiles SET image2_path = 'samples/sweater.jpeg' WHERE image2_path = 'samples/sweater.png'`).run([]);
  db.prepare(`UPDATE profiles SET image1_path = 'samples/base-portrait.jpeg' WHERE image1_path = 'samples/base-portrait.png'`).run([]);
  db.prepare(`UPDATE profiles SET image2_path = 'samples/burgundy-victorial-dress-see-through.jpeg' WHERE image2_path LIKE 'samples/burgundy-victorian%'`).run([]);
}

function seedDefaultProfiles(userId) {
  const already = db.prepare('SELECT id FROM default_profiles_seeded WHERE id = 1').get([]);
  if (already) return;

  const insert = db.prepare(`
    INSERT INTO profiles (user_id, name, prompt, negative_prompt, image1_path, image2_path)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insert.run([
    userId,
    'Clothes Swap',
    `Use Image 1 as the strict identity and body reference. Preserve the exact same face, head shape, facial features, skin tone, proportions, and body structure. Do not alter identity in any way.

Apply the outfit from Image 2 onto the subject from Image 1. Transfer only the clothing, preserving its design, structure, materials, colors, patterns, and layering accurately.

Ensure the clothing conforms naturally to the body from Image 1, with correct fit, tension, folds, and fabric behavior.

Maintain proper alignment of garments to the body (shoulders, chest, waist, hips), with realistic draping and physics.

Do not copy pose, composition, or identity from Image 2—only use it as a clothing reference.

Preserve the original pose, framing, and composition of Image 1.

Keep lighting and scene consistent with Image 1, adapting the clothing naturally into the existing environment.

Avoid distortion, warping, or fusion between body and clothing.`,
    DEFAULT_NEGATIVE_PROMPT,
    'samples/base-body.jpeg',
    'samples/sweater.jpeg',
  ]);

  insert.run([
    userId,
    'Dark Floral Studio - High Fashion Gothic',
    `Image 1: identity reference (face and body — must remain unchanged)
Image 2: clothing reference (burgundy gothic Victorian dress with sheer outer layer and black leotard structure)
((Use Image 1 as the strict identity reference. Preserve the exact same face, identity, facial structure, proportions, and body type. Do not alter or reinterpret the face in any way.))
((Apply the dress from Image 2 onto the subject from Image 1. Preserve the burgundy gothic Victorian design, including the sheer outer fabric and the black leotard-like inner structure, maintaining accurate transparency and layering.))
((Do NOT copy identity or pose from Image 2 — only use it for clothing reference.))

Studio setting with a dark floral backdrop (deep reds, blacks, and muted tones).
She stands in a sculpted editorial pose, body slightly twisted into an S-curve.
One hand under her chin, fingers poised elegantly, the other resting near her shoulder.
Controlled studio lighting with soft highlights and deep shadows, emphasizing texture and silhouette.
Expression intense yet composed, high-fashion editorial feel.
Dramatic, polished composition.`,
    DEFAULT_NEGATIVE_PROMPT,
    'samples/base-portrait.jpeg',
    'samples/burgundy-victorial-dress-see-through.jpeg',
  ]);

  db.prepare('INSERT INTO default_profiles_seeded (id) VALUES (1)').run([]);
}

module.exports = { initSchema, seedDefaultProfiles };
