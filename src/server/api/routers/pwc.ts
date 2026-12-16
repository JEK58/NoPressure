import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import {
  fetchLatestPwcResults,
  getPwcPilots,
  type PwcResults,
} from "@/server/pwc";
import { z } from "zod";

export const pwcRouter = createTRPCRouter({
  current: publicProcedure.query(async () => {
    const { event, task } = await getLatestResults();
    const pilots = event
      ? await getPwcPilots(event).catch((error) => {
          console.error(error);
          return null;
        })
      : null;
    return { event, task, pilots };
  }),
  position: publicProcedure
    .input(z.object({ pilotNumber: z.string().regex(/^\d+$/) }))
    .query(({ input }) => getPilotPosition(input.pilotNumber)),
});

// Share one fetch per minute across pilots on this server, including concurrent requests.
let latest: { expiresAt: number; results: Promise<PwcResults> } | undefined;

function getLatestResults() {
  const now = Date.now();
  if (latest && now < latest.expiresAt) return latest.results;

  const results = fetchLatestPwcResults().catch((error: unknown) => {
    // Let the next request retry immediately if scoring was unavailable.
    if (latest?.results === results) latest = undefined;
    throw error;
  });
  latest = { expiresAt: now + 60_000, results };
  return results;
}

export async function getPilotPosition(pilotNumber: string) {
  const { scores } = await getLatestResults();
  return scores[Number(pilotNumber)] ?? { position: "?" };
}
