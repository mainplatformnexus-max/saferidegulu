import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  usersTable,
  ridesTable,
  walletsTable,
  transactionsTable,
  activitiesTable,
  bodasTable,
} from "@workspace/db";
import {
  eq,
  desc,
  ilike,
  or,
  sql,
  and,
} from "drizzle-orm";

const router: IRouter = Router();

// List users
router.get("/users", async (req, res): Promise<void> => {
  const page = Math.max(1, Number(req.query["page"] ?? 1));
  const limit = Math.min(100, Math.max(1, Number(req.query["limit"] ?? 20)));
  const search = (req.query["search"] as string) ?? "";
  const status = (req.query["status"] as string) ?? "all";
  const offset = (page - 1) * limit;

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(usersTable.name, `%${search}%`),
        ilike(usersTable.phone, `%${search}%`),
        ilike(usersTable.email, `%${search}%`)
      )
    );
  }
  if (status && status !== "all") {
    conditions.push(eq(usersTable.status, status as "active" | "suspended"));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(usersTable)
      .where(where)
      .orderBy(desc(usersTable.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: sql<number>`count(*)::int` }).from(usersTable).where(where),
  ]);

  res.json({
    data: rows.map(formatUser),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// Get single user
router.get("/users/:userId", async (req, res): Promise<void> => {
  const userId = Array.isArray(req.params.userId)
    ? req.params.userId[0]
    : req.params.userId;
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(formatUser(user));
});

// Get user rides
router.get("/users/:userId/rides", async (req, res): Promise<void> => {
  const userId = Array.isArray(req.params.userId)
    ? req.params.userId[0]
    : req.params.userId;

  const rows = await db
    .select({
      ride: ridesTable,
      userName: usersTable.name,
      bodaName: bodasTable.name,
    })
    .from(ridesTable)
    .leftJoin(usersTable, eq(ridesTable.userId, usersTable.id))
    .leftJoin(bodasTable, eq(ridesTable.bodaId, bodasTable.id))
    .where(eq(ridesTable.userId, userId))
    .orderBy(desc(ridesTable.createdAt))
    .limit(50);

  res.json(rows.map((r) => formatRide(r.ride, r.userName, r.bodaName)));
});

// Get user wallet
router.get("/users/:userId/wallet", async (req, res): Promise<void> => {
  const userId = Array.isArray(req.params.userId)
    ? req.params.userId[0]
    : req.params.userId;
  const [wallet] = await db
    .select()
    .from(walletsTable)
    .where(eq(walletsTable.userId, userId));
  if (!wallet) {
    res.json({
      userId,
      balanceUgx: 0,
      totalTopUps: 0,
      totalSpent: 0,
      currency: "UGX",
    });
    return;
  }
  res.json({
    userId: wallet.userId,
    balanceUgx: Number(wallet.balanceUgx),
    totalTopUps: Number(wallet.totalTopUps),
    totalSpent: Number(wallet.totalSpent),
    currency: wallet.currency,
  });
});

// Get user transactions
router.get("/users/:userId/transactions", async (req, res): Promise<void> => {
  const userId = Array.isArray(req.params.userId)
    ? req.params.userId[0]
    : req.params.userId;
  const rows = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.userId, userId))
    .orderBy(desc(transactionsTable.createdAt))
    .limit(50);

  res.json(
    rows.map((t) => ({
      id: t.id,
      userId: t.userId,
      type: t.type,
      amountUgx: Number(t.amountUgx),
      description: t.description,
      status: t.status,
      referenceId: t.referenceId,
      createdAt: t.createdAt,
    }))
  );
});

// Get user activities
router.get("/users/:userId/activities", async (req, res): Promise<void> => {
  const userId = Array.isArray(req.params.userId)
    ? req.params.userId[0]
    : req.params.userId;
  const rows = await db
    .select()
    .from(activitiesTable)
    .where(eq(activitiesTable.userId, userId))
    .orderBy(desc(activitiesTable.createdAt))
    .limit(50);

  res.json(
    rows.map((a) => ({
      id: a.id,
      type: a.type,
      description: a.description,
      actorName: a.actorName,
      actorId: a.actorId,
      actorRole: a.actorRole,
      timestamp: a.createdAt,
    }))
  );
});

// Update user status
router.patch("/users/:userId/status", async (req, res): Promise<void> => {
  const userId = Array.isArray(req.params.userId)
    ? req.params.userId[0]
    : req.params.userId;
  const { status } = req.body as { status: string; reason?: string };

  if (status !== "active" && status !== "suspended") {
    res.status(400).json({ error: "Invalid status" });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set({ status: status as "active" | "suspended" })
    .where(eq(usersTable.id, userId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(formatUser(updated));
});

function formatUser(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    name: u.name,
    phone: u.phone,
    email: u.email,
    status: u.status,
    createdAt: u.createdAt,
    lastSeen: u.lastSeen,
    totalRides: u.totalRides,
    avatarUrl: u.avatarUrl,
    homeAddress: u.homeAddress,
    workAddress: u.workAddress,
    referralCode: u.referralCode,
  };
}

function formatRide(
  r: typeof ridesTable.$inferSelect,
  userName: string | null | undefined,
  bodaName: string | null | undefined
) {
  return {
    id: r.id,
    userId: r.userId,
    userName: userName ?? null,
    bodaId: r.bodaId,
    bodaName: bodaName ?? null,
    pickupAddress: r.pickupAddress,
    dropoffAddress: r.dropoffAddress,
    pickupLat: r.pickupLat ? Number(r.pickupLat) : null,
    pickupLng: r.pickupLng ? Number(r.pickupLng) : null,
    dropoffLat: r.dropoffLat ? Number(r.dropoffLat) : null,
    dropoffLng: r.dropoffLng ? Number(r.dropoffLng) : null,
    status: r.status,
    fareUgx: Number(r.fareUgx),
    distanceKm: Number(r.distanceKm),
    durationMinutes: r.durationMinutes,
    rating: r.rating ? Number(r.rating) : null,
    ratingComment: r.ratingComment,
    createdAt: r.createdAt,
    completedAt: r.completedAt,
  };
}

export { formatRide };
export default router;
