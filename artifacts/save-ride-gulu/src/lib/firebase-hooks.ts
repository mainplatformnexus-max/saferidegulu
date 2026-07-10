/**
 * All Firebase Realtime Database hooks for the Save Ride Gulu admin dashboard.
 *
 * Node map (from Firebase data reference):
 *   /users/{uid}                       – passenger profiles
 *   /users/{uid}/transactions/{id}     – per-user transactions
 *   /activities/{uid}/{activityId}     – per-user activity log
 *   /rideRequests/{requestId}          – all ride requests
 *   /transactions/{transactionId}      – global transaction ledger
 *   /bodas/{bodaId}                    – boda profiles + rideHistory
 *   /vehicleTypes/{typeId}             – admin-managed vehicle/moto types
 *   /platformWallet/balance            – platform float balance
 */

import { useEffect, useState } from "react";
import {
  ref,
  onValue,
  get,
  query,
  orderByChild,
  limitToLast,
  equalTo,
  startAt,
  update,
  push,
  set,
  remove,
  runTransaction,
} from "firebase/database";
import { db } from "@/lib/firebase";

// ─── Types ─────────────────────────────────────────────────────────────────

export interface FbUser {
  uid: string;
  name: string;
  phone: string;
  email: string;
  wallet: number;
  createdAt: number;
  lastSeen: number;
  accountStatus: "active" | "suspended";
  totalRides: number;
  totalSpent: number;
  platform: string;
  homeAddress?: string;
  lastLat?: number;
  lastLng?: number;
  lastLocationAt?: number;
  online?: boolean;
}

export interface FbActivity {
  id: string;
  type: string;
  description: string;
  createdAt: number;
  requestId?: string;
  fareUGX?: number;
  durationSec?: number;
  driverName?: string;
  driverPlate?: string;
  stars?: number;
  phone?: string;
}

export interface FbTransaction {
  id: string;
  transactionId?: string;
  type: string;
  amount: number;
  currency: string;
  payment: string;
  status: string;
  passengerId?: string;
  passengerName?: string;
  passengerPhone?: string;
  driverName?: string;
  driverPlate?: string;
  driverPhone?: string;
  bodaId?: string;
  requestId?: string;
  pickupName?: string;
  dropoffName?: string;
  distanceKm?: number;
  durationSec?: number;
  createdAt: number;
}

export interface FbRideRequest {
  id: string;
  passengerId: string;
  passengerName: string;
  passengerPhone: string;
  pickupLat?: number;
  pickupLng?: number;
  pickupName: string;
  dropoffLat?: number;
  dropoffLng?: number;
  dropoffName: string;
  dropoffAddr?: string;
  fareUGX: number;
  distanceKm?: number;
  etaMins?: number;
  payment: string;
  status: string;
  createdAt: number;
  updatedAt?: number;
  requestedAt?: number;
  assignedAt?: number;
  pickedUpAt?: number;
  completedAt?: number;
  cancelledAt?: number;
  bodaId?: string;
  assignedDriver?: {
    name: string;
    phone: string;
    plate: string;
    uid?: string | null;
  };
  durationSec?: number;
  passengerRating?: number;
  passengerComment?: string | null;
}

export interface FbBodaRideHistory {
  id: string;
  requestId: string;
  passengerId?: string;
  passengerName?: string;
  pickupName?: string;
  dropoffName?: string;
  fareUGX?: number;
  distanceKm?: number;
  durationSec?: number;
  rating?: number;
  payment?: string;
  completedAt?: number;
}

export interface FbBoda {
  bodaId: string;
  name: string;
  phone: string;
  plate: string;
  rating: number;
  totalRatings: number;
  ratingSum?: number;
  totalRides: number;
  status: "available" | "on_ride" | "offline";
  currentRideId?: string | null;
  currentLat?: number;
  currentLng?: number;
  lastUpdated?: number;
  createdAt?: number;
  rideHistory?: Record<string, Omit<FbBodaRideHistory, "id">>;
  nationalId?: string;
  dateOfBirth?: string;
  licenseNumber?: string;
  homeAddress?: string;
  vehicleType?: string;
  vehicleNumber?: string;
  online?: boolean;
  walletBalance?: number;
  photoUrl?: string;
  nationalIdFrontUrl?: string;
  nationalIdBackUrl?: string;
  permitFrontUrl?: string;
  permitBackUrl?: string;
}

export interface FbVehicleType {
  id: string;
  name: string;
  createdAt: number;
}

// ─── Generic hook ──────────────────────────────────────────────────────────

function useFbValue<T>(path: string, live = true): { data: T | null; loading: boolean; error: string | null } {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!path) return;
    const dbRef = ref(db, path);
    if (live) {
      const unsub = onValue(
        dbRef,
        (snap) => { setData(snap.val() as T); setLoading(false); },
        (err) => { setError(err.message); setLoading(false); }
      );
      return unsub;
    } else {
      get(dbRef)
        .then((snap) => { setData(snap.val() as T); setLoading(false); })
        .catch((err) => { setError(err.message); setLoading(false); });
      return undefined;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  return { data, loading, error };
}

// ─── Users ──────────────────────────────────────────────────────────────────

export function useAllUsers() {
  const { data, loading, error } = useFbValue<Record<string, Omit<FbUser, "uid">>>("users");
  const users: FbUser[] = data
    ? Object.entries(data).map(([uid, u]) => ({ ...u, uid }))
    : [];
  return { users, loading, error };
}

export function useUser(uid: string) {
  const { data, loading, error } = useFbValue<Omit<FbUser, "uid"> | null>(uid ? `users/${uid}` : "");
  const user: FbUser | null = data && uid ? { ...data, uid } : null;
  return { user, loading, error };
}

export function useUserActivities(uid: string) {
  const { data, loading, error } = useFbValue<Record<string, Omit<FbActivity, "id">> | null>(
    uid ? `activities/${uid}` : ""
  );
  const activities: FbActivity[] = data
    ? Object.entries(data)
        .map(([id, a]) => ({ ...a, id }))
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 50)
    : [];
  return { activities, loading, error };
}

export function useUserTransactions(uid: string) {
  const { data, loading, error } = useFbValue<Record<string, Omit<FbTransaction, "id">> | null>(
    uid ? `users/${uid}/transactions` : ""
  );
  const transactions: FbTransaction[] = data
    ? Object.entries(data)
        .map(([id, t]) => ({ ...t, id }))
        .sort((a, b) => b.createdAt - a.createdAt)
    : [];
  return { transactions, loading, error };
}

// ─── Bodas ──────────────────────────────────────────────────────────────────

export function useAllBodas() {
  const { data, loading, error } = useFbValue<Record<string, Omit<FbBoda, "bodaId">>>("bodas");
  const bodas: FbBoda[] = data
    ? Object.entries(data).map(([bodaId, b]) => ({ ...b, bodaId }))
    : [];
  return { bodas, loading, error };
}

export function useBoda(bodaId: string) {
  const { data, loading, error } = useFbValue<Omit<FbBoda, "bodaId"> | null>(
    bodaId ? `bodas/${bodaId}` : ""
  );
  const boda: FbBoda | null = data && bodaId ? { ...data, bodaId } : null;
  return { boda, loading, error };
}

// ─── Ride Requests ──────────────────────────────────────────────────────────

export function useAllRequests() {
  const { data, loading, error } = useFbValue<Record<string, Omit<FbRideRequest, "id">>>("rideRequests");
  const requests: FbRideRequest[] = data
    ? Object.entries(data)
        .map(([id, r]) => ({ ...r, id }))
        .sort((a, b) => b.createdAt - a.createdAt)
    : [];
  return { requests, loading, error };
}

export async function deleteRequest(requestId: string) {
  await remove(ref(db, `rideRequests/${requestId}`));
}

export function useRequest(requestId: string) {
  const { data, loading, error } = useFbValue<Omit<FbRideRequest, "id"> | null>(
    requestId ? `rideRequests/${requestId}` : ""
  );
  const request: FbRideRequest | null = data && requestId ? { ...data, id: requestId } : null;
  return { request, loading, error };
}

export function useBodaForRequest(bodaId: string | undefined) {
  const { data, loading } = useFbValue<Omit<FbBoda, "bodaId"> | null>(
    bodaId ? `bodas/${bodaId}` : ""
  );
  const boda: FbBoda | null = data && bodaId ? { ...data, bodaId } : null;
  return { boda, loading };
}

// ─── Global transactions ─────────────────────────────────────────────────────

export function useAllTransactions() {
  const { data, loading, error } = useFbValue<Record<string, Omit<FbTransaction, "id">>>("transactions");
  const transactions: FbTransaction[] = data
    ? Object.entries(data)
        .map(([id, t]) => ({ ...t, id }))
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 200)
    : [];
  return { transactions, loading, error };
}

// ─── Dashboard computed data ─────────────────────────────────────────────────

const ACTIVE_STATUSES = new Set(["pending", "boda_found", "arriving", "onride", "ending"]);

export function useDashboardSummary() {
  const { users, loading: lU } = useAllUsers();
  const { bodas, loading: lB } = useAllBodas();
  const { requests, loading: lR } = useAllRequests();
  const { transactions, loading: lT } = useAllTransactions();

  const loading = lU || lB || lR || lT;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayMs = todayStart.getTime();

  const onlineBodas = bodas.filter((b) => b.status === "available" || b.status === "on_ride").length;
  const activeRequests = requests.filter((r) => ACTIVE_STATUSES.has(r.status)).length;
  const todayRequests = requests.filter((r) => r.createdAt >= todayMs);
  const todayRevenue = transactions
    .filter((t) => t.createdAt >= todayMs && t.type === "ride_payment")
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  return {
    totalUsers: users.length,
    totalBodas: bodas.length,
    onlineBodas,
    activeRequests,
    totalRidesToday: todayRequests.length,
    todayRevenue,
    loading,
  };
}

export function useDashboardRevenue() {
  const { transactions, loading } = useAllTransactions();

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const byDay: Record<string, number> = {};

  for (const t of transactions) {
    if (t.type !== "ride_payment" || t.createdAt < thirtyDaysAgo) continue;
    const day = new Date(t.createdAt).toISOString().split("T")[0];
    byDay[day] = (byDay[day] || 0) + (t.amount || 0);
  }

  const revenueData = Object.entries(byDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, total]) => ({ date, total }));

  return { revenueData, loading };
}

export function useDashboardBreakdown() {
  const { requests, loading } = useAllRequests();
  const pending = requests.filter((r) => r.status === "pending").length;
  const active = requests.filter((r) => ACTIVE_STATUSES.has(r.status) && r.status !== "pending").length;
  const completed = requests.filter((r) => r.status === "completed").length;
  const cancelled = requests.filter((r) => r.status === "cancelled").length;
  return { pending, active, completed, cancelled, loading };
}

export function useRecentActivities(limit = 15) {
  // Fetch the activities node — it's a map of uid → {actId → activity}
  const { data, loading } = useFbValue<Record<string, Record<string, Omit<FbActivity, "id">>>>("activities");

  const activities: (FbActivity & { userId: string })[] = [];
  if (data) {
    for (const [userId, acts] of Object.entries(data)) {
      for (const [id, act] of Object.entries(acts)) {
        activities.push({ ...act, id, userId });
      }
    }
  }
  activities.sort((a, b) => b.createdAt - a.createdAt);

  return { activities: activities.slice(0, limit), loading };
}

// ─── Mutations ──────────────────────────────────────────────────────────────

export async function assignBodaToRequest(
  requestId: string,
  boda: { bodaId: string; name: string; phone: string; plate: string }
) {
  await update(ref(db, `rideRequests/${requestId}`), {
    status: "boda_found",
    bodaId: boda.bodaId,
    assignedDriver: { name: boda.name, phone: boda.phone, plate: boda.plate, uid: null },
    assignedAt: Date.now(),
    updatedAt: Date.now(),
  });
}

export async function updateUserStatus(uid: string, status: "active" | "suspended") {
  await update(ref(db, `users/${uid}`), { accountStatus: status });
}

export async function updateBodaStatus(bodaId: string, status: "available" | "offline") {
  await update(ref(db, `bodas/${bodaId}`), { status });
}

// ─── Admin deletions ──────────────────────────────────────────────────────────

/** Permanently deletes a rider/boda profile (including embedded documents and ride history). */
export async function deleteBoda(bodaId: string) {
  await remove(ref(db, `bodas/${bodaId}`));
}

/** Permanently deletes a customer profile, including their nested transactions. */
export async function deleteUser(uid: string) {
  await remove(ref(db, `users/${uid}`));
}

/** Deletes one entry from the global transaction ledger. */
export async function deleteTransaction(transactionId: string) {
  await remove(ref(db, `transactions/${transactionId}`));
}

/** Deletes one entry from a customer's own transaction history. */
export async function deleteUserTransaction(uid: string, transactionId: string) {
  await remove(ref(db, `users/${uid}/transactions/${transactionId}`));
}

/** Deletes one activity log entry for a given user. */
export async function deleteActivity(userId: string, activityId: string) {
  await remove(ref(db, `activities/${userId}/${activityId}`));
}

// ─── Requests for a given customer ───────────────────────────────────────────

export function useUserRequests(uid: string) {
  const { requests, loading } = useAllRequests();
  const userRequests = uid ? requests.filter((r) => r.passengerId === uid) : [];
  const successful = userRequests.filter((r) => r.status === "completed").length;
  const cancelled = userRequests.filter((r) => r.status === "cancelled").length;
  return { requests: userRequests, successful, cancelled, loading };
}

// ─── Vehicle types (admin-managed) ───────────────────────────────────────────

export function useVehicleTypes() {
  const { data, loading, error } = useFbValue<Record<string, Omit<FbVehicleType, "id">>>("vehicleTypes");
  const vehicleTypes: FbVehicleType[] = data
    ? Object.entries(data)
        .map(([id, v]) => ({ ...v, id }))
        .sort((a, b) => a.name.localeCompare(b.name))
    : [];
  return { vehicleTypes, loading, error };
}

export async function addVehicleType(name: string) {
  const newRef = push(ref(db, "vehicleTypes"));
  await set(newRef, { name, createdAt: Date.now() });
  return newRef.key;
}

// ─── Boda registration ────────────────────────────────────────────────────────

export interface NewBodaInput {
  name: string;
  phone: string;
  nationalId: string;
  dateOfBirth: string;
  licenseNumber: string;
  homeAddress: string;
  vehicleType: string;
  vehicleNumber: string;
  currentLat?: number;
  currentLng?: number;
  photoUrl?: string;
  nationalIdFrontUrl?: string;
  nationalIdBackUrl?: string;
  permitFrontUrl?: string;
  permitBackUrl?: string;
}

export type BodaDocKey = "photo" | "nationalIdFront" | "nationalIdBack" | "permitFront" | "permitBack";

const MAX_DOC_BYTES = 900 * 1024; // keep encoded images well under the RTDB per-node practical limit

/** Approximate decoded byte size of a base64 data URL (base64 encodes 3 bytes as 4 chars). */
function dataUrlByteSize(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

/**
 * Reads an image file and returns it as a compressed base64 data URL, stored
 * directly in Realtime Database. No external storage service (e.g. Firebase
 * Storage) is required — this keeps the app fully serverless on the same
 * database that's already configured.
 *
 * Throws if the file isn't an image or can't be compressed under the size
 * limit, so callers never silently persist an oversized blob to RTDB.
 */
export async function fileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Only image files are supported for document uploads.");
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

  if (dataUrlByteSize(dataUrl) <= MAX_DOC_BYTES) {
    return dataUrl;
  }

  // Downscale/recompress large images with a canvas so they fit comfortably in RTDB.
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Failed to load image for compression"));
    el.src = dataUrl;
  });

  let { width, height } = img;
  let quality = 0.85;
  let scale = 1;
  const maxDim = 1600;
  if (Math.max(width, height) > maxDim) {
    scale = maxDim / Math.max(width, height);
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image compression is not supported in this browser.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const out = canvas.toDataURL("image/jpeg", quality);
    if (dataUrlByteSize(out) <= MAX_DOC_BYTES) {
      return out;
    }
    quality = Math.max(0.35, quality - 0.12);
    scale = Math.max(0.15, scale - 0.12);
  }

  throw new Error("This image is too large to upload even after compression. Please use a smaller photo.");
}

export async function registerBoda(input: NewBodaInput) {
  const newRef = push(ref(db, "bodas"));
  await set(newRef, {
    name: input.name,
    phone: input.phone,
    plate: input.vehicleNumber,
    nationalId: input.nationalId,
    dateOfBirth: input.dateOfBirth,
    licenseNumber: input.licenseNumber,
    homeAddress: input.homeAddress,
    vehicleType: input.vehicleType,
    vehicleNumber: input.vehicleNumber,
    rating: 0,
    totalRatings: 0,
    totalRides: 0,
    status: "offline",
    walletBalance: 0,
    currentLat: input.currentLat ?? null,
    currentLng: input.currentLng ?? null,
    photoUrl: input.photoUrl ?? null,
    nationalIdFrontUrl: input.nationalIdFrontUrl ?? null,
    nationalIdBackUrl: input.nationalIdBackUrl ?? null,
    permitFrontUrl: input.permitFrontUrl ?? null,
    permitBackUrl: input.permitBackUrl ?? null,
    createdAt: Date.now(),
    lastUpdated: Date.now(),
  });
  return newRef.key;
}

/** Updates a boda's document/photo data URL field after it's been read into memory. */
export async function updateBodaDocument(bodaId: string, field: keyof Pick<FbBoda,
  "photoUrl" | "nationalIdFrontUrl" | "nationalIdBackUrl" | "permitFrontUrl" | "permitBackUrl">, dataUrl: string) {
  await update(ref(db, `bodas/${bodaId}`), { [field]: dataUrl });
}

// ─── Mark rider as coming (assign + realtime notify customer) ───────────────

export async function markRiderComing(
  requestId: string,
  boda: { bodaId: string; name: string; phone: string; plate: string },
  etaMins?: number
) {
  await update(ref(db, `rideRequests/${requestId}`), {
    status: "boda_found",
    bodaId: boda.bodaId,
    assignedDriver: { name: boda.name, phone: boda.phone, plate: boda.plate, uid: null },
    assignedAt: Date.now(),
    updatedAt: Date.now(),
    ...(etaMins ? { etaMins } : {}),
    riderComing: true,
  });
  await update(ref(db, `bodas/${boda.bodaId}`), {
    status: "on_ride",
    currentRideId: requestId,
  });
}

// ─── Platform wallet ──────────────────────────────────────────────────────────

export function usePlatformWallet() {
  // /platformWallet/balance is the source of truth. It is undefined only
  // before the node has ever been initialized (e.g. brand-new project);
  // in that case treat it as zero rather than trying to reconstruct it from
  // a truncated transaction feed.
  const { data, loading } = useFbValue<number>("platformWallet/balance");
  return { balance: data ?? 0, loading };
}

class InsufficientFundsError extends Error {
  constructor() {
    super("Insufficient platform wallet balance for this transaction.");
  }
}

async function debitWalletOrThrow(amount: number) {
  const result = await runTransaction(ref(db, "platformWallet/balance"), (current) => {
    const balance = current ?? 0;
    if (balance < amount) return undefined; // abort the transaction
    return balance - amount;
  });
  if (!result.committed) {
    throw new InsufficientFundsError();
  }
}

export async function withdrawFromWallet(phone: string, amount: number) {
  // Debit the balance first (atomically, with an insufficient-funds guard);
  // only append the ledger entry once the debit is confirmed committed, so
  // the ledger never records a withdrawal that didn't actually clear.
  await debitWalletOrThrow(amount);
  const txRef = push(ref(db, "transactions"));
  await set(txRef, {
    type: "withdrawal",
    amount,
    currency: "UGX",
    payment: "mobile_money",
    status: "completed",
    passengerPhone: phone,
    createdAt: Date.now(),
  });
}

export async function payRider(bodaId: string, bodaName: string, phone: string, amount: number) {
  await debitWalletOrThrow(amount);
  const txRef = push(ref(db, "transactions"));
  await set(txRef, {
    type: "rider_payout",
    amount,
    currency: "UGX",
    payment: "mobile_money",
    status: "completed",
    bodaId,
    driverName: bodaName,
    driverPhone: phone,
    createdAt: Date.now(),
  });
}

// ─── Location fallback ────────────────────────────────────────────────────
// Customers only get lastLat/lastLng once the mobile app explicitly reports
// live GPS. Until then, the most reliable real signal we have is the pickup
// coordinates of their most recent ride request (captured from device GPS
// at request time). Riders (bodas) work the same way via their most recent
// assigned/completed request's coordinates. This never fabricates a
// location — it only surfaces real coordinates that already exist in the
// database under a different node.

export interface DerivedLocation {
  lat: number;
  lng: number;
  at?: number;
  source: "live" | "last_ride";
}

export function deriveUserLocation(user: FbUser | null | undefined, requests: FbRideRequest[]): DerivedLocation | null {
  if (user?.lastLat != null && user?.lastLng != null) {
    return { lat: user.lastLat, lng: user.lastLng, at: user.lastLocationAt, source: "live" };
  }
  const withCoords = requests
    .filter((r) => r.passengerId === user?.uid && r.pickupLat != null && r.pickupLng != null)
    .sort((a, b) => b.createdAt - a.createdAt);
  if (withCoords[0]) {
    return { lat: withCoords[0].pickupLat!, lng: withCoords[0].pickupLng!, at: withCoords[0].createdAt, source: "last_ride" };
  }
  return null;
}

export function deriveBodaLocation(boda: FbBoda | null | undefined, requests: FbRideRequest[]): DerivedLocation | null {
  if (boda?.currentLat != null && boda?.currentLng != null) {
    return { lat: boda.currentLat, lng: boda.currentLng, at: boda.lastUpdated, source: "live" };
  }
  const withCoords = requests
    .filter((r) => r.bodaId === boda?.bodaId && r.dropoffLat != null && r.dropoffLng != null)
    .sort((a, b) => b.createdAt - a.createdAt);
  if (withCoords[0]) {
    return { lat: withCoords[0].dropoffLat!, lng: withCoords[0].dropoffLng!, at: withCoords[0].completedAt ?? withCoords[0].createdAt, source: "last_ride" };
  }
  return null;
}

// ─── Site settings ──────────────────────────────────────────────────────────

export interface FbSettings {
  businessName?: string;
  supportPhone?: string;
  supportEmail?: string;
  currency?: string;
  commissionPercent?: number;
  mapCenterLat?: number;
  mapCenterLng?: number;
}

export function useSettings() {
  const { data, loading } = useFbValue<FbSettings>("settings");
  return { settings: data ?? {}, loading };
}

export async function updateSettings(patch: Partial<FbSettings>) {
  await update(ref(db, "settings"), patch);
}
