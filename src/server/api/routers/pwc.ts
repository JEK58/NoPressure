import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { fetchLatestPwcResults, type PwcResults } from "@/server/pwc";
import { kv } from "@vercel/kv";
import { z } from "zod";

export const pwcRouter = createTRPCRouter({
  current: publicProcedure.query(async () => {
    const { event, task } = await getLatestResults();
    return { event, task };
  }),
  position: publicProcedure
    .input(z.object({ pilotNumber: z.string().regex(/^\d+$/) }))
    .query(({ input }) => getPilotPosition(input.pilotNumber)),
});

const cacheKey = "pwc:latest";

// Keep the selected task and every pilot's score together for one refresh cycle.
async function getLatestResults() {
  const hasCache = process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN;
  if (!hasCache) return fetchLatestPwcResults();

  try {
    const cached = await kv.get<PwcResults>(cacheKey);
    if (cached) return cached;
  } catch (error) {
    console.error(error);
  }

  const results = await fetchLatestPwcResults();
  try {
    await kv.set(cacheKey, results, { ex: 60 });
  } catch (error) {
    console.error(error);
  }
  return results;
}

export async function getPilotPosition(pilotNumber: string) {
  const { scores } = await getLatestResults();
  return scores[Number(pilotNumber)] ?? { position: "?" };
}
