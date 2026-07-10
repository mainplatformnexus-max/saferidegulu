import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  requestsTable,
  usersTable,
  bodasTable,
  motosTable,
} from "@workspace/db";
import { eq, desc, ilike, or, sql, and, inArray } from "drizzle-orm";

const router: IRouter = Router();

// List requests
router.get("/requests", async (req, res): Promise<void> => {
  const page = Math.max(1, Number(req.query["page"] ?? 1));
  const limit = Math.min(100, Math.max(1, Number(req.query["limit"] ?? 20)));
  const search = (req.query["search"] as string) ?? "";
  const status = (req.query["status"] as string) ?? "all";
  const offset = (page - 1) * limit;

  const conditions = [];
  if (status && status !== "all") {
    conditions.push(eq(requestsTable.status, status));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        request: requestsTable,
        customer: usersTable,
      })
      .from(requestsTable)
      .leftJoin(usersTable, eq(requestsTable.userId, usersTable.id))
      .where(where)
      .orderBy(desc(requestsTable.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(requestsTable)
      .where(where),
  ]);

  // Apply search filter on joined customer fields
  const filtered = search
    ? rows.filter(
        (r) =>
          r.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
          r.customer?.phone?.includes(search)
      )
    : rows;

  // Fetch bodas for requests that have one (use inArray — no sql injection)
  const bodaIds = [...new Set(rows.map((r) => r.request.bodaId).filter((id): id is string => !!id))];
  const bodaMap = new Map<string, typeof bodasTable.$inferSelect & { moto?: typeof motosTable.$inferSelect }>();

  if (bodaIds.length > 0) {
    const [bodas, motos] = await Promise.all([
      db.select().from(bodasTable).where(inArray(bodasTable.id, bodaIds)),
      db.select().from(motosTable).where(inArray(motosTable.bodaId, bodaIds)),
    ]);
    const motoMap = new Map(motos.map((m) => [m.bodaId, m]));
    for (const b of bodas) bodaMap.set(b.id, { ...b, moto: motoMap.get(b.id) });
  }

  res.json({
    data: filtered.map((r) =>
      formatRequest(r.request, r.customer, r.request.bodaId ? bodaMap.get(r.request.bodaId) : undefined)
    ),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// Get single request
router.get("/requests/:requestId", async (req, res): Promise<void> => {
  const requestId = Array.isArray(req.params.requestId)
    ? req.params.requestId[0]
    : req.params.requestId;

  const [row] = await db
    .select({
      request: requestsTable,
      customer: usersTable,
    })
    .from(requestsTable)
    .leftJoin(usersTable, eq(requestsTable.userId, usersTable.id))
    .where(eq(requestsTable.id, requestId));

  if (!row) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  let boda: (typeof bodasTable.$inferSelect & { moto?: typeof motosTable.$inferSelect }) | undefined;
  if (row.request.bodaId) {
    const [[b], [m]] = await Promise.all([
      db.select().from(bodasTable).where(eq(bodasTable.id, row.request.bodaId)),
      db.select().from(motosTable).where(eq(motosTable.bodaId, row.request.bodaId)),
    ]);
    if (b) boda = { ...b, moto: m };
  }

  res.json(formatRequest(row.request, row.customer, boda));
});

function formatUser(u: typeof usersTable.$inferSelect | null) {
  if (!u) {
    return {
      id: "",
      name: "Unknown",
      phone: "N/A",
      email: null,
      status: "active" as const,
      createdAt: new Date(),
      lastSeen: null,
      totalRides: 0,
      avatarUrl: null,
      homeAddress: null,
      workAddress: null,
      referralCode: null,
    };
  }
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

function formatBodaForRequest(
  b: (typeof bodasTable.$inferSelect & { moto?: typeof motosTable.$inferSelect }) | undefined
) {
  if (!b) return null;
  return {
    id: b.id,
    name: b.name,
    phone: b.phone,
    email: b.email,
    status: b.status,
    onlineStatus: b.onlineStatus,
    rating: Number(b.rating),
    totalRides: b.totalRides,
    totalEarningsUgx: Number(b.totalEarningsUgx),
    createdAt: b.createdAt,
    lastSeen: b.lastSeen,
    licenseNumber: b.licenseNumber,
    nidNumber: b.nidNumber,
    homeAddress: b.homeAddress,
    avatarUrl: b.avatarUrl,
    moto: b.moto
      ? {
          id: b.moto.id,
          bodaId: b.moto.bodaId,
          plateNumber: b.moto.plateNumber,
          make: b.moto.make,
          model: b.moto.model,
          color: b.moto.color,
          year: b.moto.year,
          insuranceExpiry: b.moto.insuranceExpiry,
          inspectionExpiry: b.moto.inspectionExpiry,
        }
      : {
          id: "",
          bodaId: b.id,
          plateNumber: "N/A",
          make: "Unknown",
          model: "Unknown",
          color: "Unknown",
          year: 0,
          insuranceExpiry: null,
          inspectionExpiry: null,
        },
  };
}

function formatRequest(
  r: typeof requestsTable.$inferSelect,
  customer: typeof usersTable.$inferSelect | null,
  boda?: typeof bodasTable.$inferSelect & { moto?: typeof motosTable.$inferSelect }
) {
  return {
    id: r.id,
    status: r.status,
    pickupAddress: r.pickupAddress,
    dropoffAddress: r.dropoffAddress,
    pickupLat: r.pickupLat ? Number(r.pickupLat) : null,
    pickupLng: r.pickupLng ? Number(r.pickupLng) : null,
    dropoffLat: r.dropoffLat ? Number(r.dropoffLat) : null,
    dropoffLng: r.dropoffLng ? Number(r.dropoffLng) : null,
    fareEstimateUgx: Number(r.fareEstimateUgx),
    actualFareUgx: r.actualFareUgx ? Number(r.actualFareUgx) : null,
    distanceKm: r.distanceKm ? Number(r.distanceKm) : null,
    cancellationReason: r.cancellationReason,
    createdAt: r.createdAt,
    acceptedAt: r.acceptedAt,
    completedAt: r.completedAt,
    customer: formatUser(customer),
    boda: formatBodaForRequest(boda),
  };
}

export default router;
