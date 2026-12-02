import type { RequestHandler } from "express";
import { openai } from "../utils/ai.js";
import { openaiModel } from "../config/env.js";
import { fetchWebsiteLinks, fetchWebsiteContent } from "../utils/website.js";

// tatlong hakbang lang to: kunin ang links, piliin ang useful pages, tapos isulat ang brief nang paunti unti.

const getLinksUserPrompt = async (url: string) => {
  let userPrompt = `Here is the list of links on the website ${url} -
Please decide which of these are relevant web links for a brochure about the company, 
respond with the full https URL in JSON format.
Do not include Terms of Service, Privacy, email links.

Links (some might be relative links):`;

  // kinukuha lahat ng <a href> sa page, tapos idinidikit sa prompt para makita ng model
  const links = await fetchWebsiteLinks(url);
  userPrompt += links.join("\n");
  return userPrompt;
};

const selectRelevantLinks = async (
  url: string,
): Promise<{ links: { type: string; url: string }[] }> => {
  // system = role ng model. user = yung actual na listahan ng links.
  const linkSystemPrompt = `
      You are a helpful assistant that helps to generate a brochure for a company.
      You are provided with a list of links found on a webpage.
      You are able to decide which of the links would be most relevant to include in a brochure about the company,
      such as links to an About page, or a Company page, or Careers/Jobs pages, and etc, like blogs
      You should respond in JSON as in this example:
  
      {
          "links": [
              {"type": "about page", "url": "https://full.url/goes/here/about"},
              {"type": "careers page", "url": "https://another.full.url/careers"}
              ... and so on
          ]
      }`;

  const linksUserPrompt = await getLinksUserPrompt(url);

  const response = await openai.chat.completions.create({
    model: openaiModel,
    messages: [
      { role: "system", content: linkSystemPrompt },
      { role: "user", content: linksUserPrompt },
    ],
    // hinihingi nating json para sigurado tayong may .links na pwedeng i-loop
    response_format: { type: "json_object" },
  });

  // string pa ang sagot ng model, kaya pina-parse para maging object
  const content = JSON.parse(response.choices[0]?.message?.content as string);

  return content;
};

const fetchPageAndAllRelevantLinks = async (url: string) => {
  // text ng homepage, tapos yung mga page na pinili ng model
  const content = await fetchWebsiteContent(url);
  const { links } = await selectRelevantLinks(url);

  // sabay sabay ang fetch. kapag ayaw ng isang site, yung link lang na yun ang nilalagyan ng note
  const pages = await Promise.all(
    links.map(async (link) => {
      const text = await fetchWebsiteContent(link.url).catch(
        () => "(could not fetch)",
      );
      return `### Link: ${link.type}\n${text}`;
    }),
  );

  const result = `## Landing Page: \n${content}\n\n## Relevant Links: \n${pages.join("\n\n")}`;
  return result;
};

const getBrochureUserPrompt = async (url: string) => {
  let userPrompt = `You are looking at a company/person,
Here are the contents of its landing page and other relevant pages;
use this information to build a short brochure of the company in markdown without code blocks.\n\n`;

  const content = await fetchPageAndAllRelevantLinks(url);
  userPrompt += content;
  // pinuputol sa 5000 chars para di sumabog ang token limit
  userPrompt = userPrompt.slice(0, 5000);
  return userPrompt;
};

export const generateBrochure: RequestHandler = async (req, res) => {
  // galing sa frontend. yung website na tinype ng user, nakaupo sa prompt
  const url = req.body.prompt;

  const brochureSystemPrompt = `
    You are an assistant that analyzes the contents of several relevant pages from a company website
    and creates a short, humorous, entertaining, witty brochure about the company for prospective customers, investors and recruits.
    Respond in markdown without code blocks.
    Include details of company culture, customers and careers/jobs if you have the information. Output should be json`;
  const userPrompt = await getBrochureUserPrompt(url);

  const stream = await openai.chat.completions.create({
    model: openaiModel,
    messages: [
      { role: "system", content: brochureSystemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
    // stream: di hinihintay ang buong sagot. padating paunti unti
    stream: true,
  });

  // sinasabi sa browser na text to, wag i-save, at simulan na agad ang sagot
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.flushHeaders();

  for await (const chunk of stream) {
    // delta = bagong piraso lang, hindi yung buong brief
    const delta = chunk.choices[0]?.delta?.content || "";
    if (delta) res.write(delta);
  }

  // tapos na ang kwento, isara ang response
  res.end();
};
