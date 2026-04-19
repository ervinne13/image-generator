# Developer Notes

## Stack

| Layer | Choice | Reason |
|---|---|---|
| Server | Node.js + Express | Simple, JS throughout, good ecosystem |
| Database | SQLite via `better-sqlite3` | Zero-config, single file, perfect for local LAN app |
| Sessions | `express-session` + `connect-sqlite3` | Persistent sessions across server restarts |
| Auth | `bcryptjs` | Password hashing, no native deps |
| File uploads | `multer` | Standard Express file upload middleware |
| Frontend | React + Vite + TailwindCSS | Fast dev experience, mobile-first styling |
| ComfyUI comms | HTTP + WebSocket (`ws`) | ComfyUI's native protocol |

## Project Structure

```
image-generator/
├── server/                    # Express server
│   ├── index.js               # Entry point, mounts routes
│   ├── db/
│   │   ├── index.js           # better-sqlite3 singleton (WAL mode, foreign keys on)
│   │   └── init.js            # Schema creation + default profile seeding
│   ├── routes/
│   │   ├── auth.js            # POST /api/auth/login, logout, GET /api/auth/me
│   │   ├── profiles.js        # CRUD + GET /api/profiles/:id/runs
│   │   ├── images.js          # Upload, history, file serving, ComfyUI output proxy
│   │   ├── generate.js        # POST /api/generate, GET /api/generate/status (SSE)
│   │   └── user.js            # GET /api/user/last-input
│   ├── middleware/
│   │   └── requireAuth.js     # Session guard
│   └── lib/
│       ├── comfy.js           # ComfyUI REST client (upload image, submit prompt, get history)
│       └── workflowPatcher.js # Patches workflow.json nodes by _meta.title
├── client/                    # React + Vite frontend
│   └── src/
│       ├── api.js             # Typed fetch wrappers for all API endpoints
│       ├── App.jsx            # Route definitions + auth gate
│       ├── pages/
│       │   ├── Login.jsx
│       │   ├── Home.jsx       # Main screen: all inputs + run button
│       │   ├── SeedConfig.jsx # Seed lock/value screen (navigates back with state)
│       │   └── ProfileGallery.jsx  # Grid gallery + lightbox for a profile's outputs
│       └── components/
│           ├── ImageUploader.jsx       # Two-slot image picker with drag-drop + history
│           ├── PromptInput.jsx         # Textarea + saved prompts dropdown
│           ├── NegativePromptToggle.jsx # Hidden by default, revealed by link
│           ├── SeedDisplay.jsx         # Link to seed config, shows lock state
│           └── ProfileActions.jsx      # Profile picker, save/update, gallery link
├── scripts/
│   └── register.js            # CLI user registration: node scripts/register.js
├── samples/                   # Default sample images (committed)
├── uploads/                   # User-uploaded images (gitignored)
├── data/                      # SQLite databases (gitignored)
├── .env                       # Gitignored — copy from .env.example
└── workflow.json              # Gitignored — ComfyUI API-format workflow
```

## Key Design Decisions

### Workflow patching
`workflow.json` is already in ComfyUI API format (flat `{ nodeId: { class_type, inputs, _meta } }`).
Nodes are located by `_meta.title`, not by ID, so the patcher is resilient to node ID changes.
When `input_image_2` is absent, its node gets `mode: 4` (bypass) — matching how you'd disable it in the ComfyUI UI.

### Generation status (SSE)
ComfyUI doesn't push status to our app directly. The flow is:
1. Server submits workflow to ComfyUI → receives `prompt_id`
2. Server connects to ComfyUI WebSocket (`ws://{host}/ws?clientId={uuid}`) to receive progress
3. Server relays progress to the browser via Server-Sent Events (`/api/generate/status`)
4. When ComfyUI sends `executing` with `node: null`, generation is complete
5. Server fetches `/history/{prompt_id}` to get output filenames, stores in `profile_runs`, then notifies browser

### Image serving
ComfyUI output images are proxied through `/api/images/output?filename=...` to avoid CORS issues and keep the frontend agnostic of the ComfyUI host.

### Profile ID → output prefix
Each profile gets a zero-padded 5-digit ID used as part of `output_file_prefix`:
`api/generated-00001` → ComfyUI saves as `api/generated-00001-2026-04-17-221603_00001_.png`

### Default profiles
Seeded once per database on first `node scripts/register.js` run, tracked by the `default_profiles_seeded` table. Subsequent registrations don't duplicate them.

## Patterns

- **DB singleton**: `server/db/index.js` exports one `better-sqlite3` instance. All routes import this directly — no connection pooling needed for SQLite.
- **Sync SQLite calls**: `better-sqlite3` is synchronous by design. Express route handlers stay simple `(req, res)` functions without async/await for DB calls.
- **SSE per user**: `generate.js` maintains a `Map<userId, Set<res>>` of active SSE connections. Multiple tabs for the same user all receive updates.
- **api.js pattern**: Single `request()` helper with `credentials: include` ensures the session cookie is always sent. Each domain (auth, profiles, images, generate) exports a plain object of async functions.

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Register a user (also seeds the default profiles)
node scripts/register.js

# 3. Start dev servers (server on :3000, client on :5173 with proxy)
npm run dev

# 4. Open http://localhost:5173
```

## Deployment (LAN / Tailscale)

Build the client and let Express serve it:

```bash
cd client && npm run build
cd ..
node server/index.js
# Access at http://<host-ip>:3000
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `COMFY_HOST` | — | `host:port` of ComfyUI, e.g. `192.168.0.110:8188` |
| `SESSION_SECRET` | `dev-secret` | Long random string for session signing |
| `PORT` | `3000` | Express listen port |

## Adding Sample Images

Place images in `samples/`. Default profiles reference:
- `samples/base-body.png` — Clothes Swap image 1
- `samples/sweater.png` — Clothes Swap image 2
- `samples/base-portrait.png` — Gothic profile image 1
- `samples/burgundy-victorian-dress-see-through.png` — Gothic profile image 2
