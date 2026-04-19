# Image Generator — Build Plan

## Stack Decision
- **Backend**: Node.js + Express
- **Database**: SQLite via `better-sqlite3`
- **Auth**: `bcryptjs` + `express-session`
- **File uploads**: `multer`
- **Frontend**: React + Vite + TailwindCSS
- **ComfyUI comms**: REST + WebSocket (`ws` package)

## Workflow Strategy (IMPORTANT)

`workflow.json` is the **API format** (flat `{ "node_id": { class_type, inputs, _meta } }`).
Find nodes by `_meta.title`, then patch the `inputs` field directly before submitting.

### Modifying nodes in workflow.json
| Title                  | Node ID | Class          | Field to patch |
|------------------------|---------|----------------|----------------|
| `input_positive_prompt`| 12      | PrimitiveString | `inputs.value` |
| `input_negative_prompt`| 13      | PrimitiveString | `inputs.value` |
| `output_file_prefix`   | 2       | PrimitiveString | `inputs.value` = `api/generated-{padded_id}` |
| `input_seed`           | 15      | Seed (rgthree)  | `inputs.seed`  |
| `input_image_1`        | 3       | LoadImage       | `inputs.image` = filename from ComfyUI upload |
| `input_image_2`        | 11      | LoadImage       | `inputs.image` = filename from ComfyUI upload |

### Image upload to ComfyUI
Before submitting the workflow, upload each image via:
```
POST http://{COMFY_HOST}/upload/image
Content-Type: multipart/form-data
  image=<file binary>
  type=input
  overwrite=true
```
Response returns `{ name, subfolder, type }` — use `name` as the widgets_values filename.

If input_image_2 is absent, also disable node 11 (set `mode: 4` = bypassed, or just leave
widgets_values pointing to the same file as image 1 — TBD; test with ComfyUI).

### Submitting workflow to ComfyUI
```
POST http://{COMFY_HOST}/prompt
Content-Type: application/json
{
  "client_id": "<uuid>",
  "prompt": <the flat API-format object>,    // see NOTE below
  "extra_data": { "extra_pnginfo": { "workflow": <modified workflow.json> } }
}
```

> **RESOLVED**: workflow.json IS already in API format. No conversion needed.

### Tracking generation status
- On `/prompt` submission, ComfyUI returns `{ prompt_id }`.
- Connect to `ws://{COMFY_HOST}/ws?clientId={uuid}` to receive progress events.
- Events include `execution_start`, `progress`, `executing`, `executed`, `execution_error`.
- Server relays status to frontend via its own WebSocket or SSE.
- When `executed` is received, the output images are in ComfyUI's output folder.

### Reading output images
```
GET http://{COMFY_HOST}/history/{prompt_id}
```
Returns `outputs` per node — find the SaveImage node (sg_20) output to get the filenames.
Then serve images to frontend via:
```
GET http://{COMFY_HOST}/view?filename={name}&type=output
```
The server proxies these to avoid CORS issues.

## Output file naming
Per brief: `{output_file_prefix}-{timestamp:%Y-%m-%d-%H%M%S}_00001_.png`
- `output_file_prefix` = `api/generated-{0-padded profile id}` e.g. `api/generated-00001`
- ComfyUI saves to its own output folder; we read them back via `/history/{prompt_id}`

## Project Structure
```
image-generator/
├── server/
│   ├── index.js
│   ├── db/
│   │   ├── index.js          # DB singleton (better-sqlite3)
│   │   └── init.js           # schema creation + default profile seeding
│   ├── routes/
│   │   ├── auth.js           # POST /api/login, POST /api/logout, GET /api/me
│   │   ├── profiles.js       # CRUD for prompt profiles
│   │   ├── images.js         # image upload + history
│   │   └── generate.js       # POST /api/generate, WS /api/status
│   ├── middleware/
│   │   └── requireAuth.js
│   └── lib/
│       ├── comfy.js          # ComfyUI REST + WS client
│       └── workflowPatcher.js # patch workflow nodes by title
├── client/
│   ├── index.html
│   ├── vite.config.js        # proxy /api → server
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api.js            # fetch wrapper
│       ├── components/
│       │   ├── ImageUploader.jsx
│       │   ├── PromptInput.jsx
│       │   ├── NegativePromptToggle.jsx
│       │   ├── SeedDisplay.jsx
│       │   └── ProfileActions.jsx
│       └── pages/
│           ├── Login.jsx
│           ├── Home.jsx          # main generate screen
│           ├── SeedConfig.jsx    # seed config sub-screen
│           └── ProfileGallery.jsx
├── scripts/
│   └── register.js           # CLI: node scripts/register.js
├── uploads/                  # user-uploaded images (gitignored)
├── data/                     # SQLite db file (gitignored)
├── samples/                  # existing sample images
├── .env                      # gitignored
├── .env.example
├── .gitignore
├── package.json              # workspaces: server + client
└── developer-notes.md
```

## Database Schema
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE profiles (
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

CREATE TABLE image_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  filename TEXT NOT NULL,
  original_name TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE profile_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_id INTEGER NOT NULL REFERENCES profiles(id),
  prompt_id TEXT,               -- ComfyUI prompt_id
  output_files TEXT,            -- JSON array of filenames
  ran_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_last_input (
  user_id INTEGER PRIMARY KEY REFERENCES users(id),
  prompt TEXT,
  negative_prompt TEXT,
  image1_path TEXT,
  image2_path TEXT,
  seed_locked INTEGER DEFAULT 0,
  seed_value INTEGER,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## Default Profiles to Seed
1. **Clothes Swap** — images: `samples/base-body.png`, `samples/sweater.png`
2. **Dark Floral Studio - High Fashion Gothic** — images: `samples/base-portrait.png`, `samples/burgundy-victorian-dress-see-through.jpeg`
Both use default negative prompt.

## Open Questions for User
1. Can they export the workflow in **API format** from ComfyUI ("Save (API Format)" button)?  
   If yes, save as `workflow_api.json` (gitignored) — this simplifies the server significantly.
2. When `input_image_2` is absent, should we disable that node or leave it pointing at image 1?
3. Confirm: default negative prompt =  
   `"text, blurry, low quality, overexposed, harsh shadows, extra fingers deformed hands, extra hands, bad anatomy, watermark, text, logo, cartoon, anime style plastic skin, oversharpened"`

## Next Session Checklist
- [ ] Clarify workflow format question (API vs graph)
- [ ] Initialize Node.js workspace (package.json with workspaces)
- [ ] Set up Express server skeleton + SQLite init
- [ ] Set up React + Vite + Tailwind client
- [ ] Build auth flow (register script, login/logout API, session)
- [ ] Build profile CRUD API
- [ ] Build image upload + history API
- [ ] Build workflowPatcher utility
- [ ] Build ComfyUI client (REST + WS)
- [ ] Build generate endpoint
- [ ] Build all frontend pages/components
- [ ] Seed default profiles
- [ ] Write developer-notes.md
- [ ] Wire up .gitignore
