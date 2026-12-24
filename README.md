# SceneBurn

Track, rate and discover movies and TV shows: https://sceneburn.com

React, TypeScript, Vite and Tailwind, with a Supabase database.

## Run it locally

```sh
npm install
npm run dev
```

`npm run build` creates the production site in `dist/`.

## Settings

The site reads `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_SUPABASE_PROJECT_ID`
from `.env` or from the host's environment variables. When the database moves, also update
`project_id` in `supabase/config.toml` and the sitemap address in `public/robots.txt`.

## Hosting

`netlify.toml` holds the Netlify build settings. Server functions live in `supabase/functions`.
