import { load, type CheerioAPI } from "cheerio";

const indexUrl = new URL("https://scoring.pwca.org/");

interface PwcEvent {
  id: string;
  name: string;
}

interface PwcTask {
  number: number;
  date?: string;
  url: string;
}

interface Score {
  position: string;
  leadingPoints?: string;
  percentage?: string;
}

export interface PwcResults {
  event: PwcEvent | null;
  task: PwcTask | null;
  scores: Record<number, Score>;
}

async function fetchPage(url: string) {
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`PWC returned ${response.status} for ${url}`);
  }
  return load(await response.text());
}

export async function getPwcEvents() {
  const $ = await fetchPage(indexUrl.href);
  const events: PwcEvent[] = [];
  if (!$) return events;

  for (const link of $("h2 a[href]")) {
    const url = new URL($(link).attr("href") ?? "", indexUrl);
    const id = url.pathname.match(/^\/([\w-]+)\/?$/)?.[1];
    const name = $(link).text().trim();
    if (url.origin === indexUrl.origin && id && name) {
      events.push({ id, name });
    }
  }

  // PWCA appends events chronologically, even when the season year differs.
  return events.reverse();
}

function getTasks($: CheerioAPI, eventUrl: string) {
  const tasks: PwcTask[] = [];
  for (const link of $("a[href]")) {
    const url = new URL($(link).attr("href") ?? "", eventUrl);
    if (!url.href.startsWith(eventUrl)) continue;
    // Only the open task has no suffix. "f" and "t" are separate rankings.
    const match = /\/task(\d+)\.html$/i.exec(url.pathname);
    if (!match) continue;

    tasks.push({
      number: Number(match[1]),
      date: $(link)
        .text()
        .match(/\d{4}-\d{2}-\d{2}/)?.[0],
      url: url.href,
    });
  }

  return tasks.sort((a, b) => {
    if (a.date && b.date && a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.number - a.number;
  });
}

const pilotLists = new Map<
  string,
  { expiresAt: number; pilots: Promise<Record<number, string> | null> }
>();

export async function getPwcPilots(event: PwcEvent) {
  const now = Date.now();
  for (const [id, entry] of pilotLists) {
    if (entry.expiresAt <= now) pilotLists.delete(id);
  }
  const cached = pilotLists.get(event.id);
  if (cached) return cached.pilots;

  // Share in-flight requests too, but let the next poll retry a failed fetch.
  const entry = { expiresAt: now + 5 * 60_000, pilots: fetchPwcPilots(event) };
  pilotLists.set(event.id, entry);
  try {
    const pilots = await entry.pilots;
    if (!pilots) entry.expiresAt = now + 60_000;
    return pilots;
  } catch (error) {
    if (pilotLists.get(event.id) === entry) pilotLists.delete(event.id);
    throw error;
  }
}

async function fetchPwcPilots(event: PwcEvent) {
  const url = new URL(`${event.id}/pilots.html`, indexUrl);
  const $ = await fetchPage(url.href);
  if (!$) return null;

  // The roster includes registered pilots even before the first task is scored.
  const pilots: Record<number, string> = {};
  for (const table of $("table.result")) {
    const headers = $(table)
      .find("th")
      .map((_, th) => $(th).text().trim().toLowerCase())
      .get();
    const id = headers.indexOf("id");
    const name = headers.indexOf("name");
    if (id < 0 || name < 0) continue;

    for (const row of $(table).find("tr")) {
      const cells = $(row).children("td");
      const number = cells.eq(id).text().trim();
      const pilot = cells.eq(name).text().trim().replace(/\s+/g, " ");
      if (/^\d+$/.test(number) && pilot) pilots[Number(number)] = pilot;
    }
  }
  return Object.keys(pilots).length ? pilots : null;
}

function getScores($: CheerioAPI) {
  const scores: Record<number, Score> = {};
  for (const table of $("table.result")) {
    // Some tasks also have alerts, waypoints or scoring parameters in tables.
    const headers = $(table)
      .find("th")
      .map((_, th) => $(th).text().toLowerCase().replace(/[.\s]/g, ""))
      .get();
    const rank = headers.indexOf("#");
    const id = headers.indexOf("id");
    const lead = headers.findIndex(
      (h) => h === "leadpoints" || h === "leadingpoints",
    );
    if (rank < 0 || id < 0) continue;
    const hasScores = lead >= 0 || headers.includes("totalpoints");
    if (!hasScores && !headers.includes("status")) continue;

    let maxLeading = 0;
    for (const row of $(table).find("tr")) {
      const cells = $(row).children("td");
      const pilot = cells.eq(id).text().trim();
      const position = cells.eq(rank).text().trim();
      if (!/^\d+$/.test(pilot) || !/^\d+$/.test(position)) continue;

      const score: Score = { position };
      const points = lead >= 0 ? cells.eq(lead).text().trim() : "";
      if (points && Number.isFinite(Number(points))) {
        score.leadingPoints = points;
        maxLeading = Math.max(maxLeading, Number(points));
      }
      scores[Number(pilot)] = score;
    }

    for (const score of Object.values(scores)) {
      if (score.leadingPoints === undefined) continue;
      score.percentage = maxLeading
        ? ((Number(score.leadingPoints) / maxLeading) * 100).toFixed(0)
        : "0";
    }
    if (Object.keys(scores).length) break;
  }
  return scores;
}

export async function fetchLatestPwcResults(): Promise<PwcResults> {
  const [event] = await getPwcEvents();
  if (!event) return { event: null, task: null, scores: {} };

  const eventUrl = new URL(`${event.id}/`, indexUrl).href;
  const $ = await fetchPage(eventUrl);
  if ($) {
    // A task can be listed before the first rankings are published.
    for (const task of getTasks($, eventUrl)) {
      const page = await fetchPage(task.url);
      if (!page) continue;
      const scores = getScores(page);
      if (Object.keys(scores).length) return { event, task, scores };
    }
  }
  return { event, task: null, scores: {} };
}
