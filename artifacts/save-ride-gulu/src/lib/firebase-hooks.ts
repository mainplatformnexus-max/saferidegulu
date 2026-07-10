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
