import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";

type Theme = "light" | "dark";

function collectText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value))
    return value.map(collectText).filter(Boolean).join("\n\n");
  if (value && typeof value === "object") {
    return Object.values(value).map(collectText).filter(Boolean).join("\n\n");
  }
  return "";
}

function visibleBrief(content: string): string {
  const trimmed = content.trim();
  if (!trimmed.startsWith("{")) return content;

  try {
    const text = collectText(JSON.parse(trimmed));
    if (text) return text;
  } catch {
    // the JSON object is still arriving
  }

  const start = trimmed.indexOf('": "');
  if (start === -1) return "";
  return trimmed
    .slice(start + 4)
    .replace(/"\s*}\s*$/, "")
    .replace(/\\n/g, "\n")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");
}

async function readBrief(website: string, onText: (text: string) => void) {
  const res = await fetch("/api/ai/brochure", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: website }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(
      body?.error?.message ?? `Request failed: ${res.status} ${res.statusText}`,
    );
  }
  if (!res.body) throw new Error("The brief could not be written.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    const brief = visibleBrief(text);
    if (brief) onText(brief);
  }
}

function websiteUrl(value: string): string | null {
  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.href;
  } catch {
    return null;
  }
}

function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  );

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    setTheme(next);
  }

  return { theme, toggleTheme };
}

export default function Brochure() {
  const { theme, toggleTheme } = useTheme();
  const [url, setUrl] = useState("");
  const [brochure, setBrochure] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isWriting, setIsWriting] = useState(false);
  const briefRef = useRef<HTMLElement>(null);
  const pinBrief = useRef(false);
  const today = new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(
    new Date(),
  );

  useEffect(() => {
    if (!pinBrief.current || (!brochure && !error)) return;
    pinBrief.current = false;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    briefRef.current?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
  }, [brochure, error]);

  async function writeBrief(event: FormEvent) {
    event.preventDefault();
    const website = websiteUrl(url.trim());
    if (!website) {
      setError("Enter a website address, like https://example.com.");
      setBrochure(null);
      return;
    }

    setUrl(website);
    setError(null);
    setBrochure(null);
    setIsWriting(true);
    pinBrief.current = true;

    try {
      await readBrief(website, setBrochure);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "The brief could not be written.",
      );
    } finally {
      setIsWriting(false);
    }
  }

  return (
    <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 gap-x-16 gap-y-10 px-6 py-10 sm:px-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:py-16">
      <aside className="rise flex items-start justify-between gap-6 lg:flex-col lg:justify-start">
        <div>
          <p className="text-xs tracking-[0.14em] text-[var(--accent)] uppercase">
            Recruiters and investors
          </p>
          <p className="mt-4 max-w-56 text-sm leading-relaxed text-[var(--muted)]">
            A short brief from a public website. What they do, how they work,
            and where they are hiring.
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          aria-pressed={theme === "dark"}
          className="shrink-0 text-sm text-[var(--muted)] underline decoration-[var(--rule)] underline-offset-4 hover:text-[var(--ink)]"
        >
          {theme === "dark" ? "Light paper" : "Dark paper"}
        </button>
      </aside>

      <div>
        <header className="rise rise-late">
          <p className="text-sm text-[var(--muted)]">{today}</p>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl leading-[0.95] font-semibold tracking-tight sm:text-6xl">
            One page, from their own site.
          </h1>
        </header>

        <form
          onSubmit={writeBrief}
          className="rise rise-later mt-10 flex flex-col gap-4 sm:flex-row sm:items-end"
        >
          <label className="block min-w-0 flex-1 text-sm text-[var(--muted)]">
            Company website
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              type="text"
              inputMode="url"
              autoComplete="url"
              placeholder="https://example.com"
              spellCheck={false}
              className="mt-2 w-full border-b border-[var(--rule)] bg-transparent py-2 font-[family-name:var(--font-body)] text-lg text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={isWriting || !url.trim()}
            className="h-11 shrink-0 bg-[var(--ink)] px-5 text-sm text-[var(--paper)] hover:bg-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isWriting ? "Writing…" : "Write the brief"}
          </button>
        </form>

        <section
          ref={briefRef}
          className="mt-14 scroll-mt-10"
          aria-busy={isWriting}
        >
          {isWriting && !brochure && (
            <div role="status" className="rise">
              <p className="text-sm text-[var(--muted)]">
                Reading the site and setting the page.
              </p>
              <div className="draw mt-4 h-px w-full bg-[var(--accent)]" />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rise max-w-prose text-base text-[var(--accent)]"
            >
              {error}
            </p>
          )}

          {!isWriting && !error && !brochure && (
            <p className="max-w-prose text-lg leading-relaxed text-[var(--muted)]">
              Paste the company site. The brief is written for someone deciding
              whether to call, hire, or invest.
            </p>
          )}

          {brochure && (
            <article className="brochure-prose prose prose-lg rise max-w-[68ch]">
              <ReactMarkdown
                components={{
                  a: ({ href, children }) => (
                    <a href={href} target="_blank" rel="noreferrer">
                      {children}
                    </a>
                  ),
                }}
              >
                {brochure}
              </ReactMarkdown>
            </article>
          )}
        </section>
      </div>
    </div>
  );
}
