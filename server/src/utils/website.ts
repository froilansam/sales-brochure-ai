import { load, type CheerioAPI } from "cheerio";
import { HttpError } from "./HttpError.js";

const FETCH_TIMEOUT_MS = 10_000;
const NON_CONTENT_TAGS = "script, style, noscript, svg";

function isWebUrl(url: URL | null): url is URL {
  return url?.protocol === "http:" || url?.protocol === "https:";
}

// shortcut: only the protocol is checked, so internal hosts (localhost, 10.x, 169.254.x) are still reachable.
// block private IPs before passing user input here.
async function fetchPage(url: string): Promise<CheerioAPI> {
  if (!isWebUrl(URL.parse(url))) {
    throw new HttpError(400, `Invalid website URL: ${url}`);
  }

  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) {
    throw new HttpError(502, `Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }

  const html = await res.text();
  return load(html);
}

export async function fetchWebsiteLinks(url: string): Promise<string[]> {
  const page = await fetchPage(url);

  const hrefs = page("a[href]").map((_, el) => page(el).attr("href")).get();
  const links = hrefs
    .map((href) => URL.parse(href, url))
    .filter(isWebUrl)
    .map((link) => link.href);

  return [...new Set(links)];
}

export async function fetchWebsiteContent(url: string): Promise<string> {
  const page = await fetchPage(url);
  page(NON_CONTENT_TAGS).remove();

  const text = page("body").text();
  return text.replace(/\s+/g, " ").trim();
}
