/** @jest-environment node */

interface Position {
  position: string | number;
  score?: string;
  leadingPoints?: string;
}

interface ErrorResponse {
  error: string;
}

const headers = {
  // Authorization: env.API_KEY,
};

it("lists all three platforms and includes PWC events", async () => {
  const res = await fetch("http://localhost:3000/api/v1/comps", { headers });
  const platforms = (await res.json()) as { name: string; comps: unknown[] }[];

  expect(platforms).toHaveLength(3);
  const latest = platforms.find((p) => p.name === "PWC")?.comps[0];
  expect(latest).toHaveProperty("id", expect.any(String));
  expect(latest).toHaveProperty("name", expect.any(String));
});

it("finds all pilots in a Flyevent comp", async () => {
  const id = "2413";
  const expectedNumPilots = 90;
  const res = await fetch(
    `http://localhost:3000/api/v1/flyevent/pilots?groupId=${id}`,
    { headers },
  );
  const comps = (await res.json()) as unknown[];

  expect(comps.length).toBe(expectedNumPilots);
});

describe.each(["flyevent", "flymaster"])("%s validation", (platform) => {
  const baseUrl = `http://localhost:3000/api/v1/${platform}`;

  it("rejects a non-numeric group ID", async () => {
    const res = await fetch(`${baseUrl}/pilots?groupId=F2413`, { headers });
    expect(res.status).toBe(400);
    const error = (await res.json()) as ErrorResponse;
    expect(error.error).toBe(
      "groupId must be a valid number (in string format)",
    );
  });

  it("rejects a non-numeric pilot ID", async () => {
    const res = await fetch(`${baseUrl}/position?groupId=2413&pilotId=1x`, {
      headers,
    });
    expect(res.status).toBe(400);
  });
});

it("finds all pilots in a Flymaster comp", async () => {
  const id = "5444";
  const expectedNumPilots = 40;
  const res = await fetch(
    `http://localhost:3000/api/v1/flymaster/pilots?groupId=${id}`,
    { headers },
  );
  const comps = (await res.json()) as unknown[];

  expect(comps.length).toBe(expectedNumPilots);
});

it("finds the correct position for a pilot in a Flyevent comp", async () => {
  interface Position {
    position: number;
    score: string;
  }

  const pilotId = "196";
  const groupId = "2413";

  const expectedPosition = 1;
  const expectedScore = "595.0";

  const res = await fetch(
    `http://localhost:3000/api/v1/flyevent/position?groupId=${groupId}&pilotId=${pilotId}`,
    { headers },
  );
  const position = (await res.json()) as Position;

  expect(position.position).toBe(expectedPosition);
  expect(position.score).toBe(expectedScore);
});

it("finds the correct position for a pilot in a Flymaster group", async () => {
  interface Position {
    position: number;
    score: string;
  }

  const pilotId = "168498";
  const groupId = "5444";

  const expectedPosition = 23;
  const expectedScore = undefined;

  const res = await fetch(
    `http://localhost:3000/api/v1/flymaster/position?groupId=${groupId}&pilotId=${pilotId}`,
    { headers },
  );
  const position = (await res.json()) as Position;

  expect(position.position).toBe(expectedPosition);
  expect(position.score).toBe(expectedScore);
});

it("looks up the latest PWC position by pilot number alone", async () => {
  const res = await fetch(
    "http://localhost:3000/api/v1/pwc/position?pilotId=44",
    { headers },
  );
  expect(res.status).toBe(200);
  const position = (await res.json()) as Position;
  // The field of pilots changes with each competition.
  expect(position.position).toMatch(/^(\d+|\?)$/);
});

it("rejects a non-numeric PWC pilot number", async () => {
  const res = await fetch(
    "http://localhost:3000/api/v1/pwc/position?pilotId=44x",
    { headers },
  );
  expect(res.status).toBe(400);
});
