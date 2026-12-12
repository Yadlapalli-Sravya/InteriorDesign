# InteriorForge AI — AI-Powered Interior Home Design Studio

InteriorForge AI transforms hand-drawn pencil sketches, interior architectural drawings, and room layout sketches into photorealistic, editorial-grade interior designs while preserving room structure, walls, doors, windows, furniture placement, and perspective.

## Key Capabilities

- **AI Interior Renderer**: Drag-and-drop sketch upload (`PNG`, `JPG`, `JPEG`), 10 room types, 12 curated interior design styles with visual previews, color palettes, materials, lighting moods, camera perspectives, Gemini Vision sketch structure analysis, and real image-to-image rendering via Cloudflare Workers AI FLUX (`@cf/black-forest-labs/flux-2-klein-9b`) or Replicate ControlNet fallback.
- **Interactive Before & After Comparison**: Drag slider comparing the original hand-drawn pencil sketch against the photorealistic AI render, plus one-click HD PNG download (`1024 × 1024` standard and `1536 × 1536` / `2048 × 2048` HD exports).
- **Sketch Studio**: Non-destructive OpenCV & Pillow preprocessing (crop presets, 90°/180°/270° rotation, grayscale conversion, Canny edge detection, and pencil line contrast enhancement) that keeps the original upload intact.
- **Design Gallery**: Curated interior inspirations across Living Rooms, Bedrooms, Kitchens, Bathrooms, Dining Rooms, and Office Interiors, plus personal saved renders.
- **My Projects**: Create, rename, delete, and inspect multi-version interior design projects stored in SQLite (development) or PostgreSQL (production via `DATABASE_URL`).

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Zustand, Lucide React
- **Backend**: Python, FastAPI, SQLAlchemy, Pydantic v2, Pillow, OpenCV
- **AI**: Google Gemini Vision (`google-genai`) + Cloudflare Workers AI FLUX.2 Klein 9B (`image-to-image`)

## Quick Start

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in the project root and fill in your credentials:

```bash
cp .env.example .env
```

Required variables for full AI functionality:

- `GEMINI_API_KEY`: Google AI Studio key for Gemini Vision sketch analysis
- `CLOUDFLARE_ACCOUNT_ID` & `CLOUDFLARE_API_TOKEN`: Cloudflare Workers AI credentials for FLUX image-to-image rendering (`Workers AI: Read & Edit` permission)
- Optional: `REPLICATE_API_TOKEN` as an alternate image-to-image provider
- Optional: `DATABASE_URL` (defaults to `sqlite:///./interiorforge.db`; supports `postgresql://...`)

> If AI credentials are not configured yet, the rest of the studio (landing page, dashboard, Sketch Studio, gallery, and project management) remains fully operational and displays clear setup diagnostics.

### 2. Install Backend Dependencies

```bash
pip install -r requirements.txt
```

### 3. Install & Build Frontend

```bash
npm --prefix web install
npm --prefix web run build
```

### 4. Run the Unified Application

```bash
python run.py
```

Open **http://localhost:8000** in your browser.

For frontend hot-reload development alongside the backend:

```bash
# Terminal 1
python run.py

# Terminal 2
npm --prefix web run dev
```

## API Endpoints

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/health` | `GET` | Service health & frontend build status |
| `/api/diagnostics` | `GET` | Non-secret AI provider configuration status |
| `/api/dashboard/summary` | `GET` | Dashboard metrics, recent projects, sketches & inspirations |
| `/api/uploads/sketch` | `POST` | Validate and store uploaded pencil sketch |
| `/api/uploads/sample/{sample_id}` | `POST` | Load a built-in architectural sample sketch |
| `/api/sketch/analyze` | `POST` | Run Gemini Vision sketch structure analysis |
| `/api/sketch/prompt` | `POST` | Build structured interior design prompt preview |
| `/api/sketch/process` | `POST` | Non-destructive Sketch Studio transformations |
| `/api/render/options` | `GET` | Room types, 12 styles, materials, palettes, lighting & cameras |
| `/api/render/generate` | `POST` | Full Sketch → Analysis → Image-to-Image HD Render workflow |
| `/api/downloads/{kind}/{filename}` | `GET` | Download PNG files as attachments |
| `/api/projects` | `GET`, `POST` | List or create studio projects |
| `/api/projects/{id}` | `GET`, `PATCH`, `DELETE` | Inspect versions, rename, or delete projects |
| `/api/gallery` | `GET` | Filter curated & personal gallery items |
| `/api/gallery/save/{render_id}` | `POST` | Save a generated render to personal gallery |
| `/api/settings` | `GET`, `PUT` | Read or update studio defaults |

## Running Tests

```bash
pytest -v
```
