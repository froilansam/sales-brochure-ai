# Sales Brochure

![A cream paper page with the headline One page](docs/cover.jpg)

Paste a company's website. Get a one-page brief for a recruiter or an investor: what they do, how they work, and where they are hiring.

The page is a printed brief, not a chat. You type a URL, the brief is written on the page, and the text shows up as it is written.

![Letterpress mark](docs/mark.jpg)

## What it does

1. Reads the public homepage and collects its links.
2. Asks the model which pages belong in a brochure (about, company, careers, blog). Terms, privacy, and email links are left out.
3. Reads those pages and writes a short brief.
4. Streams the brief back so the page fills in while it is still being written.

Pages that only appear after JavaScript runs are not read. The reader looks at the HTML that comes back from the site.

## Stack

| | |
|---|---|
| API | Node, Express 5, TypeScript |
| Model | OpenAI, streamed |
| Page | React, Vite, Tailwind |
| HTML | Cheerio |

## Run it

You need Node 20 or newer and an OpenAI key.

```bash
npm install
cp server/.env.example server/.env
```

Put your key in `server/.env`, then:

```bash
npm run dev
```

- The page is [http://localhost:5173](http://localhost:5173).
- The API is [http://localhost:3000](http://localhost:3000).

The page sends `/api` to the API, so you do not set a URL in the browser.

`npm run dev` starts both. `npm run build` builds both. `npm start` runs the built API. `npm run typecheck` checks both.

## Environment

`server/.env`:

| Name | What it is |
|---|---|
| `PORT` | API port. Default `3000`. |
| `CORS_ORIGIN` | The page origin. Default `http://localhost:5173`. |
| `OPENAI_API_KEY` | Required. |
| `OPENAI_MODEL` | Optional. Default is in `server/src/config/env.ts`. |
| `OPENAI_API_URL` | Optional. Default `https://api.openai.com/v1`. |
| `OPENAI_API_VERSION` | Optional. Sent as the `OpenAI-Beta` header. |

If something else is already using port 3000, change `PORT` and the proxy in `client/vite.config.ts` to the same port.

## Layout

```
server/src
  app.ts                  Express app
  controller/ai.controller.ts
  routes/                 /api/health and /api/ai/brochure
  utils/website.ts        fetch links and page text
  utils/ai.ts             OpenAI client
client/src
  components/Brochure.tsx the page
```

`POST /api/ai/brochure` with `{ "prompt": "https://example.com" }` streams the brief as plain text.
