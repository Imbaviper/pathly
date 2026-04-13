# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Structure

This is a monorepo with two sub-projects:

- `backend/` — Node.js/Express + TypeScript API server
- `mobile/` — React Native (bare workflow) mobile app

## Backend

### Commands (run from `backend/`)

```bash
npm run dev      # Start dev server with hot-reload via nodemon + ts-node
npm run build    # Compile TypeScript to dist/
npm start        # Run compiled dist/index.js
```

### Architecture

- Entry: `src/index.ts` — Express app, mounts `/api/roadmap` router
- `src/routes/roadmap.ts` — Two endpoints:
  - `POST /api/roadmap/generate` — generates the first batch of 5 steps synchronously, then fires off background generation for the remainder via `setImmediate`
  - `POST /api/roadmap/generate-next` — generates the next batch of 5 steps for an existing roadmap
- `src/services/ollama.ts` — Calls a local Ollama instance to generate roadmap steps as JSON. Prompts are written in Russian. Falls back to placeholder steps on error.

### Environment Variables (`backend/.env`)

| Variable | Purpose |
|---|---|
| `PORT` | Server port (default 3000) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Supabase service role key (bypasses RLS) |
| `OLLAMA_URL` | Ollama base URL (default `http://localhost:11434`) |
| `OLLAMA_MODEL` | Model name to use for generation |
| `TAVILY_API_KEY` | Tavily search API key (used in `test-tavily.ts`) |

The Ollama model must be running locally before the backend can generate steps. Default model in `.env` is `llama3.2`.

## Mobile

### Commands (run from `mobile/`)

```bash
npm start                # Start Metro bundler
npm run android          # Build and run on Android emulator/device
npm run ios              # Build and run on iOS simulator/device
npm run lint             # Run ESLint
npm test                 # Run Jest tests
npx jest path/to/file    # Run a single test file
```

For iOS first-time setup:
```bash
bundle install           # Install CocoaPods gem
bundle exec pod install  # Install native iOS dependencies
```

### Architecture

**Navigation** (`src/navigation/index.tsx`): Auth-gated stack. Unauthenticated users see Login/Register; authenticated users see Home → CreatePlan → Roadmap.

**Auth** (`src/hooks/useAuth.ts`): Supabase session listener — drives the navigation gate.

**Supabase client** (`src/lib/supabase.ts`): Initialized with `AsyncStorage` for session persistence. Anon key is hardcoded (public key, safe for client).

**Screens:**
- `HomeScreen` — Lists all roadmaps with progress. Fetches roadmap rows and step completion counts from Supabase directly.
- `CreatePlanScreen` — 2-step wizard. Step 1: pick type (skill/habit/custom) and title. Step 2 (skill only): select known subtopics (predefined skills) or pick a level (custom skill). Calls the backend `POST /api/roadmap/generate`.
- `RoadmapScreen` — Shows current active step with description and resources. Completing a step unlocks the next. Steps beyond the current are locked. Shows a "generating…" indicator when backend is still generating steps.

**Constants:**
- `src/constants/colors.ts` — Single color palette used across all screens.
- `src/constants/skillTopics.ts` — `PREDEFINED_SKILLS` (with subtopics) and `LEVELS` used in the creation wizard.

### Backend URL

`CreatePlanScreen` hardcodes `http://10.0.2.2:3000` as the backend URL — this is the Android emulator's alias for `localhost`. For physical device or iOS testing this needs to change to the host machine's local IP.

## Data Model (Supabase)

- `roadmaps` — `id, title, type ('skill'|'habit'|'custom'), steps_count, created_at`
- `steps` — `id, roadmap_id, order_index, title, description, resources (array), is_unlocked, is_completed, completed_at`
- `skill_tags` — `roadmap_id, tag, tag_type ('knows'|'wants')` — stores the skill context used when regenerating steps
