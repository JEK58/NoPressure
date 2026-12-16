/** @jest-environment node */

import type * as PwcRouterModule from "@/server/api/routers/pwc";
import { fetchLatestPwcResults, getPwcEvents } from "@/server/pwc";

let router: typeof PwcRouterModule;

beforeEach(async () => {
  // Start each test with a fresh server cache.
  jest.resetModules();
  router = await import("@/server/api/routers/pwc");
});

const index = "https://scoring.pwca.org/";
const eventUrl = index + "superfinal-2025/";
const events = `
  <h2><a href="valadares-2026">Valadares 2026</a></h2>
  <h2><a href="superfinal-2025">SUPERFINAL 2025</a></h2>
  <h2><a href="https://example.com/other">Other</a></h2>`;
const tasks = `
  <a href="pilots.html">List of pilots</a>
  <a href="task10.html"><span>Task10</span> - <span>2026-05-25</span></a>
  <a href="task9.html">Task9 - 2026-05-24</a>
  <a href="task10f.html">Female</a>
  <a href="task10t.html">Teams</a>
  <a href="ranking0.html">Overall</a>`;
const roster = `
  <table class="result">
    <tr><th>#</th><th>Id</th><th>Name</th></tr>
    <tr><td>1</td><td>44</td><td>María  López</td></tr>
    <tr><td>44</td><td>0717</td><td>Alex Smith</td></tr>
  </table>`;
const standings = `
  <table class="result">
    <tr><th>#</th><th>Id</th><th>Name</th><th>Lead.<br>points</th><th>Total<br>points</th></tr>
    <tr><td>1</td><td>44</td><td>A</td><td>166.2</td><td>970.0</td></tr>
    <tr><td>2</td><td>611</td><td>B</td><td> 85.9 </td><td>950.0</td></tr>
  </table>`;

function mockScoring(pages: Record<string, string | number> = {}) {
  const site: Record<string, string | number> = {
    [index]: events,
    [eventUrl]: tasks,
    [eventUrl + "pilots.html"]: roster,
    [eventUrl + "task10.html"]: standings,
    ...pages,
  };
  return jest.spyOn(global, "fetch").mockImplementation((input) => {
    const url = input instanceof Request ? input.url : input.toString();
    const page = site[url];
    if (page === undefined) throw new Error(`Unexpected request for ${url}`);
    return Promise.resolve(
      typeof page === "number"
        ? new Response(null, { status: page })
        : new Response(page),
    );
  });
}

afterEach(() => {
  jest.restoreAllMocks();
  jest.resetAllMocks();
});

it("uses the last published event even when its season year is earlier", async () => {
  mockScoring();
  await expect(getPwcEvents()).resolves.toEqual([
    { id: "superfinal-2025", name: "SUPERFINAL 2025" },
    { id: "valadares-2026", name: "Valadares 2026" },
  ]);
});

it("selects the latest open task and reads PWC Id, rank and decimal leading points", async () => {
  mockScoring();
  const { task, scores } = await fetchLatestPwcResults();
  expect(task).toEqual({
    number: 10,
    date: "2026-05-25",
    url: eventUrl + "task10.html",
  });
  expect(scores["44"]).toEqual({
    position: "1",
    leadingPoints: "166.2",
    percentage: "100",
  });
  expect(scores["611"]).toEqual({
    position: "2",
    leadingPoints: "85.9",
    percentage: "52",
  });
});

it("uses the latest date and keeps a live rank before leading points are available", async () => {
  mockScoring({
    [eventUrl]: tasks + '<a href="task8.html">Task8 - 2026-05-26</a>',
    [eventUrl + "task8.html"]: `
      <table class="result">
        <tr><th>Id</th><th>#</th><th>Status</th></tr>
        <tr><td>44</td><td>6</td><td>Flying</td></tr>
      </table>`,
  });
  await expect(router.getPilotPosition("0044")).resolves.toEqual({
    position: "6",
  });
});

it("skips missing or unscored days, alerts and non-pilot tables", async () => {
  mockScoring({
    [eventUrl]: tasks + '<a href="task11.html">Task11 - 2026-05-26</a>',
    [eventUrl + "task11.html"]: 404,
    [eventUrl + "task10.html"]: `
      <table class="result">
        <tr><th>#</th><th>Id</th><th>Lead.<br>points</th></tr>
        <tr><td>—</td><td>44</td><td></td></tr>
      </table>`,
    [eventUrl + "task9.html"]: `
      <h2>Alerts</h2>
      <table class="result"><tr><th>#</th><th>Id</th><th>Alert</th></tr></table>
      <table class="result"><tr><th>No</th><th>Id</th></tr></table>
      <table class="result">
        <tr><th>#</th><th>Id</th><th>Lead. points</th></tr>
        <tr><td>3</td><td>44</td><td>0.0</td></tr>
        <tr><td>3</td><td>45</td><td>—</td></tr>
      </table>`,
  });
  const { task, scores } = await fetchLatestPwcResults();
  expect(task?.number).toBe(9);
  expect(scores["44"]).toEqual({
    position: "3",
    leadingPoints: "0.0",
    percentage: "0",
  });
  expect(scores["45"]).toEqual({ position: "3" });
});

it("identifies pilots by PWC Id before the first task without reusing older scores", async () => {
  mockScoring({ [eventUrl]: '<a href="pilots.html">List of pilots</a>' });
  const { pilots, task } = await router.pwcRouter.createCaller({}).current();
  expect(task).toBeNull();
  expect(pilots).toEqual({ 44: "María López", 717: "Alex Smith" });
  await expect(router.getPilotPosition("44")).resolves.toEqual({
    position: "?",
  });
});

it("keeps the task available when the pilot list is missing", async () => {
  const clock = jest.spyOn(Date, "now").mockReturnValue(0);
  const fetchMock = mockScoring({ [eventUrl + "pilots.html"]: 404 });
  const caller = router.pwcRouter.createCaller({});
  const current = await caller.current();
  expect(current.pilots).toBeNull();
  expect(current.task?.number).toBe(10);
  await caller.current();
  expect(fetchMock).toHaveBeenCalledTimes(4);
  clock.mockReturnValue(60_000);
  await caller.current();
  expect(fetchMock).toHaveBeenCalledTimes(8);
});

it("shares concurrent pilot lookups and refreshes the roster after five minutes", async () => {
  const clock = jest.spyOn(Date, "now").mockReturnValue(0);
  const fetchMock = mockScoring();
  const caller = router.pwcRouter.createCaller({});
  const [first, second] = await Promise.all([
    caller.current(),
    caller.current(),
  ]);
  expect(first.pilots?.[44]).toBe("María López");
  expect(second.pilots).toEqual(first.pilots);
  const rosterRequests = () =>
    fetchMock.mock.calls.filter(([url]) => url === eventUrl + "pilots.html");
  expect(rosterRequests()).toHaveLength(1);
  clock.mockReturnValue(299_999);
  await caller.current();
  expect(rosterRequests()).toHaveLength(1);
  clock.mockReturnValue(300_000);
  await caller.current();
  expect(rosterRequests()).toHaveLength(2);
});

it("loads a different roster as soon as the latest competition changes", async () => {
  const clock = jest.spyOn(Date, "now").mockReturnValue(0);
  const fetchMock = mockScoring({
    [index + "next-event/"]: '<a href="pilots.html">List of pilots</a>',
    [index + "next-event/pilots.html"]: roster.replace(
      "María  López",
      "Pat Lee",
    ),
  });
  const caller = router.pwcRouter.createCaller({});
  expect((await caller.current()).pilots?.[44]).toBe("María López");
  clock.mockReturnValue(60_000);
  fetchMock.mockResolvedValueOnce(
    new Response('<h2><a href="next-event">Next event</a></h2>'),
  );
  expect((await caller.current()).pilots?.[44]).toBe("Pat Lee");
});

it("retries a failed pilot request without waiting for cache expiry", async () => {
  const { getPwcPilots } = await import("@/server/pwc");
  const event = { id: "superfinal-2025", name: "SUPERFINAL 2025" };
  mockScoring().mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(getPwcPilots(event)).rejects.toThrow("503");
  await expect(getPwcPilots(event)).resolves.toMatchObject({
    44: "María López",
  });
});

it("shares the selected task across pilots and never looks up an absent pilot on a different day", async () => {
  jest.replaceProperty(process, "env", {
    ...process.env,
    KV_REST_API_URL: "https://example.com",
    KV_REST_API_TOKEN: "mock",
  });
  const fetchMock = mockScoring();
  const clock = jest.spyOn(Date, "now").mockReturnValue(1000);
  const caller = router.pwcRouter.createCaller({});
  const [current, score] = await Promise.all([
    caller.current(),
    caller.position({ pilotNumber: "44" }),
  ]);
  expect(current.task?.number).toBe(10);
  expect(current).not.toHaveProperty("scores");
  expect(score).toEqual({
    position: "1",
    leadingPoints: "166.2",
    percentage: "100",
  });
  await expect(caller.position({ pilotNumber: "1" })).resolves.toEqual({
    position: "?",
  });
  expect(fetchMock).toHaveBeenCalledTimes(4);
  clock.mockReturnValue(61_000);
  await expect(router.getPilotPosition("44")).resolves.toEqual(score);
  expect(fetchMock).toHaveBeenCalledTimes(7);
});

it("retries after an upstream error without caching the failure", async () => {
  mockScoring().mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(router.getPilotPosition("44")).rejects.toThrow("503");
  await expect(router.getPilotPosition("44")).resolves.toMatchObject({
    position: "1",
  });
});
