import type { NextApiRequest, NextApiResponse } from "next";
import { getFlyeventGroups } from "@/server/api/routers/flyevent";
import { getFlymasterGroups } from "@/server/api/routers/flymaster";
import { getPwcEvents } from "@/server/pwc";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  try {
    const [flyevent, flymaster, pwc] = await Promise.all([
      getFlyeventGroups(),
      getFlymasterGroups(),
      getPwcEvents().catch((error) => {
        console.error(error);
        return [];
      }),
    ]);

    const comps = [
      {
        name: "Flyevent / SRS",
        endpoint: "/flyevent",
        comps: flyevent,
      },
      {
        name: "Flymaster",
        endpoint: "/flymaster",
        comps: flymaster,
      },
      {
        name: "PWC",
        endpoint: "/pwc",
        comps: pwc,
      },
    ];
    res.status(200).json(comps);
  } catch (err) {
    res.status(500).json({ error: "failed to load data" });
  }
}
