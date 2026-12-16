/** @jest-environment node */

import { getFlymasterPosition } from "@/server/api/routers/flymaster";

describe("getFlymasterPosition", () => {
  it("reads rankings from Flymaster's current scoring endpoint", async () => {
    const fetchMock = jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(Response.json({ st: 837435287 }))
      .mockResolvedValueOnce(
        Response.json({
          aaData: [["674826", 3, "", "Darko Stankovski"]],
        }),
      );

    await expect(getFlymasterPosition("7784", "674826")).resolves.toEqual({
      position: 3,
    });

    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://lt.flymaster.net/scoring/7784/837435240",
      expect.any(Object),
    );
  });
});
