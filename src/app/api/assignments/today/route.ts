import { error, handle, json } from "@/server/http";
import { todosFor } from "@/server/assignments";

export const dynamic = "force-dynamic";

/** GET ?profileId=…&date=YYYY-MM-DD — assignments the kid still has to do that day. */
export const GET = handle("fetch assigned tests", async (req: Request) => {
  const sp = new URL(req.url).searchParams;
  const profileId = sp.get("profileId");
  const date = sp.get("date");
  if (!profileId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return error("profileId and date are required", 400);
  return json(await todosFor(profileId, date));
});
