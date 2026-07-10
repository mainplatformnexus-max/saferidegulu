import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  bodasTable,
  motosTable,
  ridesTable,
  bodaLocationsTable,
  usersTable,
} from "@workspace/db";
import { eq, desc, ilike, or, sql, and, inArray } from "drizzle-orm";
import { formatRide } from "./users";

const router: IRouter = Router();

// Get all boda locations — MUST be before /:bodaId to avoid route shadowing
router.get("/bodas/locations", async (req, res): Promise<void> => {
  const rows = await db
    .select({
      location: bodaLocationsTable,
      name: bodasTable.name,
      onlineStatus: bodasTable.onlineStatus,
    })
    .from(bodaLocationsTable)
    .innerJoin(bodasTable, eq(bodaLocationsTable.bodaId, bodasTable.id))
    .where(eq(bodasTable.onlineStatus, "online"));

  res.json(
    rows.map((r) => ({
      bodaId: r.location.bodaId,
      bodaName: r.name,
      lat: Number(r.location.lat),
      lng: Number(r.location.lng),
      onlineStatus: r.onlineStatus,
      updatedAt: r.location.updatedAt,
    }))
  );
});

// List bodas
router.get("/bodas", async (req, res): Promise<void> => {
  const page = Math.max(1, Number(req.query["page"] ?? 1));
  const limit = Math.min(100, Math.max(1, Number(req.query["limit"] ?? 20)));
  const search = (req.query["search"] as string) ?? "";
  const status = (req.query["status"] as string) ?? "all";
  const offset = (page - 1) * limit;

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(bodasTable.name, `%${search}%`),
        ilike(bodasTable.phone, `%${search}%`),
        ilike(bodasTable.licenseNumber, `%${search}%`)
      )
    );
  }
  if (status && status !== "all") {
    if (status === "online" || status === "offline") {
      conditions.push(eq(bodasTable.onlineStatus, status as "online" | "offline"));
    } else {
      conditions.push(eq(bodasTable.status, status as "active" | "suspended"));
    }
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(bodasTable)
      .where(where)
      .orderBy(desc(bodasTable.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: sql<number>`count(*)::int` }).from(bodasTable).where(where),
  ]);

  let motoMap: Map<string, typeof motosTable.$inferSelect> = new Map();
  if (rows.length > 0) {
    const bodaIds = rows.map((b) => b.id);
    const motos = await db
      .select()
      .from(motosTable)
      .where(inArray(motosTable.bodaId, bodaIds));
    for (const m of motos) motoMap.set(m.bodaId, m);
  }

  res.json({
    data: rows.map((b) => formatBoda(b, motoMap.get(b.id))),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// Get single boda
router.get("/bodas/:bodaId", async (req, res): Promise<void> => {
  const bodaId = Array.isArray(req.params.bodaId)
    ? req.params.bodaId[0]
    : req.params.bodaId;

  const [[boda], [moto]] = await Promise.all([
    db.select().from(bodasTable).where(eq(bodasTable.id, bodaId)),
    db.select().from(motosTable).where(eq(motosTable.bodaId, bodaId)),
  ]);

  if (!boda) {
    res.status(404).json({ error: "Boda not found" });
    return;
  }
  res.json(formatBoda(boda, moto));
});

// Get boda rides
router.get("/bodas/:bodaId/rides", async (req, res): Promise<void> => {
  const bodaId = Array.isArray(req.params.bodaId)
    ? req.params.bodaId[0]
    : req.params.bodaId;

  const rows = await db
    .select({
      ride: ridesTable,
      userName: usersTable.name,
      bodaName: bodasTable.name,
    })
    .from(ridesTable)
    .leftJoin(usersTable, eq(ridesTable.userId, usersTable.id))
    .leftJoin(bodasTable, eq(ridesTable.bodaId, bodasTable.id))
    .where(eq(ridesTable.bodaId, bodaId))
    .orderBy(desc(ridesTable.createdAt))
    .limit(50);

  res.json(rows.map((r) => formatRide(r.ride, r.userName, r.bodaName)));
});

// Get boda location
router.get("/bodas/:bodaId/location", async (req, res): Promise<void> => {
  const bodaId = Array.isArray(req.params.bodaId)
    ? req.params.bodaId[0]
    : req.params.bodaId;

  const [[loc], [boda]] = await Promise.all([
    db
      .select()
      .from(bodaLocationsTable)
      .where(eq(bodaLocationsTable.bodaId, bodaId)),
    db.select().from(bodasTable).where(eq(bodasTable.id, bodaId)),
  ]);

  res.json({
    bodaId,
    bodaName: boda?.name ?? "Unknown",
    lat: loc ? Number(loc.lat) : 2.7748,
    lng: loc ? Number(loc.lng) : 32.2991,
    onlineStatus: boda?.onlineStatus ?? "offline",
    updatedAt: loc?.updatedAt ?? new Date(),
  });
});

// Update boda status
router.patch("/bodas/:bodaId/status", async (req, res): Promise<void> => {
  const bodaId = Array.isArray(req.params.bodaId)
    ? req.params.bodaId[0]
    : req.params.bodaId;
  const { status } = req.body as { status: string };

  if (status !== "active" && status !== "suspended") {
    res.status(400).json({ error: "Invalid status" });
    return;
  }

  const [[updated], [moto]] = await Promise.all([
    db
      .update(bodasTable)
      .set({ status: status as "active" | "suspended" })
      .where(eq(bodasTable.id, bodaId))
      .returning(),
    db.select().from(motosTable).where(eq(motosTable.bodaId, bodaId)),
  ]);

  if (!updated) {
    res.status(404).json({ error: "Boda not found" });
    return;
  }
  res.json(formatBoda(updated, moto));
});

function formatBoda(
  b: typeof bodasTable.$inferSelect,
  moto?: typeof motosTable.$inferSelect
) {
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
    moto: moto
      ? {
          id: moto.id,
          bodaId: moto.bodaId,
          plateNumber: moto.plateNumber,
          make: moto.make,
          model: moto.model,
          color: moto.color,
          year: moto.year,
          insuranceExpiry: moto.insuranceExpiry,
          inspectionExpiry: moto.inspectionExpiry,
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

export default router;
