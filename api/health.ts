import { sql } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { json, route, type ApiRequest, type ApiResponse } from "@shared/server/http";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    let dbOk = false;
    try {
      await getDb().execute(sql`select 1`);
      dbOk = true;
    } catch {
      dbOk = false;
    }
    json(res, 200, {
      status: "ok",
      service: "safepath-ethiopia-api",
      database: dbOk ? "connected" : "unavailable",
      time: new Date().toISOString(),
    });
  })(req, res);
}
