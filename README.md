# sales brochure

![a cream paper page with the headline one page](docs/cover.jpg)

an llm application. paste a company website and the model writes a one page brief, the kind a recruiter or investor would actually read. what they do, how they work, where theyre hiring.

the ai does two jobs. first it picks which pages are worth reading. then it writes the brief. the app just fetches the site and shows the text while the model is still talking.

its not a chat. you type a url and the brief shows up on the page while its still being written.

![letterpress mark](docs/mark.jpg)

## what it does

- reads the homepage and grabs the links
- asks the model which pages belong in a brochure. about, company, careers, blog. skips terms, privacy, and email links
- reads those pages and writes a short brief
- streams it back so you see the text as it lands

pages that only show up after javascript runs wont be read. we just look at the html the site sends back.

## stack

nothing crazy. node, express 5, and typescript for the api. openai is the llm, and the brief is streamed. react, vite, and tailwind for the page. cheerio to read the html.

## run it

need node 20 or newer, and an openai key.

```bash
npm install
cp server/.env.example server/.env
```

put the key in `server/.env`, then:

```bash
npm run dev
```

page is http://localhost:5173. api is http://localhost:3000.

the page sends `/api` to the api, so you dont set a url in the browser.

## scripts

- `npm run dev` starts both
- `npm run build` builds both
- `npm start` runs the built api
- `npm run typecheck` checks both

## env

`server/.env`

- `PORT`, default `3000`
- `CORS_ORIGIN`, default `http://localhost:5173`
- `OPENAI_API_KEY`, this one you actually need
- `OPENAI_MODEL`, optional
- `OPENAI_API_URL`, optional, default `https://api.openai.com/v1`
- `OPENAI_API_VERSION`, optional. sent as the `OpenAI-Beta` header

if something else is already on port 3000, change `PORT` and the proxy in `client/vite.config.ts` to the same port.

## layout

tldr, the files that matter:

- `server/src/controller/ai.controller.ts` writes the brief
- `server/src/utils/website.ts` fetches links and page text
- `client/src/components/Brochure.tsx` is the page

`POST /api/ai/brochure` with `{ "prompt": "https://example.com" }` streams the brief as plain text.
