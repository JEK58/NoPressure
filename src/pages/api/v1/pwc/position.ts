import type { NextApiRequest, NextApiResponse } from "next";
import { getPilotPosition } from "@/server/api/routers/pwc";
import { z } from "zod";

export const querySchema = z.object({
  pilotId: z.string().regex(/^\d+$/),
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  try {
    const { pilotId } = querySchema.parse(req.query);
    const position = await getPilotPosition(pilotId);
    res.status(200).json(position);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.message });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
}
