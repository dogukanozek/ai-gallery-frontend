# ai-gallery-frontend

React + Vite frontend for the AI Gallery Management Project.

## Architecture Rules
- Single-user local mode for initial phases (opens directly to the gallery workspace, no login screen).
- Keep all API calls, upload queues, and filter builders inside `src/api/` as framework-agnostic pure JavaScript modules so they can be reused by React Native later.
- Configure backend base URL via `VITE_API_BASE_URL` in `.env`.
- Use `@tanstack/react-query` for server state and `@tanstack/react-virtual` for large photo grids.
- Keep all code, comments, and identifiers in English.
