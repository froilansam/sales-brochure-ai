<p align="center">
  <img src="docs/mark.jpg" width="120" alt="Sales Brochure mark">
</p>

<h1 align="center">Sales Brochure</h1>

<p align="center">
  An LLM application that turns a company website into a one-page brief.
</p>

<p align="center">
  <img src="docs/cover.jpg" alt="A cream paper page with the headline One page">
</p>

A recruiter or an investor pastes a public URL. The model reads the site and writes a short brief: what the company does, how it works, and where it is hiring. The text appears on the page while it is still being written.

## How it works

The model has two jobs.

1. **Choose the pages.** The app fetches the homepage and collects every link. The model keeps the ones that belong in a brochure, such as about, company, careers, and blog. Terms, privacy, and email links are left out.
2. **Write the brief.** The app reads those pages and asks the model for a short brochure. The reply is streamed, so the page fills in as the tokens arrive.

The reader uses the HTML the site returns. Content that only appears after JavaScript runs is not included.

## Stack

**API**

- Node.js and TypeScript
- Express 5
- OpenAI SDK, streamed chat completions
- Cheerio, for reading HTML
- Helmet, CORS, and Morgan

**Page**

- React 19
- Vite
- Tailwind CSS 4, with the typography plugin
- react-markdown

**Tooling**

- tsx, to run the API in development
- concurrently, so one command starts both apps
- npm workspaces

Zod and express-rate-limit are installed. They are not wired into a route yet.

## Run it

Node 20 or newer, and an OpenAI API key.

```bash
npm install
cp server/.env.example server/.env
```

Add the key to `server/.env`, then start both the API and the page:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API listens on [http://localhost:3000](http://localhost:3000). The page proxies `/api` to the API, so the browser does not need a separate base URL.

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the API and the page |
| `npm run build` | Builds both |
| `npm start` | Runs the built API |
| `npm run typecheck` | Type-checks both |

## Environment

Copy `server/.env.example` to `server/.env`.

| Variable | Required | Default |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | |
| `PORT` | | `3000` |
| `CORS_ORIGIN` | | `http://localhost:5173` |
| `OPENAI_MODEL` | | Set in `server/src/config/env.ts` |
| `OPENAI_API_URL` | | `https://api.openai.com/v1` |
| `OPENAI_API_VERSION` | | Sent as the `OpenAI-Beta` header |

If port 3000 is already taken, set `PORT` and point the proxy in `client/vite.config.ts` at the same port.

## Project

```
server/src/controller/ai.controller.ts   writes the brief
server/src/utils/website.ts              fetches links and page text
server/src/utils/ai.ts                   OpenAI client
client/src/components/Brochure.tsx       the page
```

`POST /api/ai/brochure` accepts `{ "prompt": "https://example.com" }` and streams the brief as plain text.
