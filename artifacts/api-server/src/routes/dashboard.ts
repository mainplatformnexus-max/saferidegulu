import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  usersTable,
  bodasTable,
  requestsTable,
  ridesTable,
  activitiesTable,
} from "@workspace/db";
import { sql, eq, gte, and, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [[userCount], [bodaCount], [activeReqs], [onlineBodas], [ridesToday], [newUsersToday], [revenueToday]] =
    await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(usersTable),
      db.select({ count: sql<number>`count(*)::int` }).from(bodasTable),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(requestsTable)
        .where(eq(requestsTable.status, "active")),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(bodasTable)
        .where(eq(bodasTable.onlineStatus, "online")),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(ridesTable)
        .where(gte(ridesTable.createdAt, today)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(usersTable)
        .where(gte(usersTable.createdAt, today)),
      db
        .select({ total: sql<number>`coalesce(sum(fare_ugx::numeric), 0)::numeric` })
        .from(ridesTable)
        .where(and(gte(ridesTable.createdAt, today), eq(ridesTable.status, "done"))),
    ]);

  res.json({
    totalUsers: userCount?.count ?? 0,
    totalBodas: bodaCount?.count ?? 0,
    activeRequests: activeReqs?.count ?? 0,
    totalRidesToday: ridesToday?.count ?? 0,
    totalRevenueTodayUgx: Number(revenueToday?.total ?? 0),
    onlineBodas: onlineBodas?.count ?? 0,
    newUsersToday: newUsersToday?.count ?? 0,
  });
});

router.get("/dashboard/recent-activity", async (req, res): Promise<void> => {
  const limit = Number(req.query["limit"] ?? 20);
  const rows = await db
    .select()
    .from(activitiesTable)
    .orderBy(desc(activitiesTable.createdAt))
    .limit(limit);

  res.json(
    rows.map((r) => ({
      id: r.id,
      type: r.type,
      description: r.description,
      actorName: r.actorName,
      actorId: r.actorId,
      actorRole: r.actorRole,
      timestamp: r.createdAt,
    }))
  );
});

router.get("/dashboard/request-breakdown", async (req, res): Promise<void> => {
  const rows = await db
    .select({
      status: requestsTable.status,
      count: sql<number>`count(*)::int`,
    })
    .from(requestsTable)
    .groupBy(requestsTable.status);

  const breakdown = { active: 0, accepted: 0, done: 0, cancelled: 0 };
  for (const row of rows) {
    const s = row.status as keyof typeof breakdown;
    if (s in breakdown) breakdown[s] = row.count;
  }
  res.json(breakdown);
});

router.get("/dashboard/revenue", async (req, res): Promise<void> => {
  const since = new Date();
  since.setDate(since.getDate() - 30);
  since.setHours(0, 0, 0, 0);

  const rows = await db
    .select({
      date: sql<string>`date_trunc('day', created_at)::date::text`,
      amountUgx: sql<number>`coalesce(sum(fare_ugx::numeric), 0)::numeric`,
      rideCount: sql<number>`count(*)::int`,
    })
    .from(ridesTable)
    .where(and(gte(ridesTable.createdAt, since), eq(ridesTable.status, "done")))
    .groupBy(sql`date_trunc('day', created_at)`)
    .orderBy(sql`date_trunc('day', created_at)`);

  res.json(
    rows.map((r) => ({
      date: r.date,
      amountUgx: Number(r.amountUgx),
      rideCount: r.rideCount,
    }))
  );
});

export default router;
