import { useParams, Link } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Phone, Star, MapPin, Bike, MoreVertical, Ban, CheckCircle } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatUGX, formatDateTime, formatRelativeTime, bodaStatusLabel } from "@/lib/utils";
import { useBoda, updateBodaStatus, type FbBodaRideHistory } from "@/lib/firebase-hooks";

export default function BodaDetail() {
  const { id } = useParams<{ id: string }>();
  const bodaId = id || "";
  const { boda, loading } = useBoda(bodaId);
  const [toggling, setToggling] = useState(false);

  const handleStatusToggle = async () => {
    if (!boda) return;
    setToggling(true);
    try {
      await updateBodaStatus(bodaId, boda.status === "offline" ? "available" : "offline");
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <div className="space-y-6"><Skeleton className="h-[400px] w-full" /></div>;
  if (!boda) return <div className="p-8 text-center text-muted-foreground">Boda not found.</div>;

  const initials = boda.name?.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "?";
  const plate = boda.plate || boda.bodaId.replace(/_/g, " ");

  const rideHistory: (FbBodaRideHistory & { id: string })[] = boda.rideHistory
    ? Object.entries(boda.rideHistory)
        .map(([rid, r]) => ({ ...r, id: rid }))
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
    : [];

  const totalEarnings = rideHistory.reduce((s, r) => s + (r.fareUGX ?? 0), 0);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/bodas" className="p-2 -ml-2 rounded-full hover:bg-slate-100 text-slate-500 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-3">
            Boda Profile
            <Badge variant={boda.status === "offline" ? "suspended" : "active"} className="uppercase">
              {bodaStatusLabel(boda.status)}
            </Badge>
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                boda.status === "available" ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" :
                boda.status === "on_ride" ? "bg-blue-500 shadow-[0_0_8px_rgba(37,99,235,0.6)]" :
                "bg-slate-300"
              }`}
            />
          </h2>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon"><MoreVertical className="w-4 h-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={handleStatusToggle}
              disabled={toggling}
              className={boda.status !== "offline" ? "text-red-600" : "text-green-600"}
            >
              {boda.status !== "offline"
                ? <><Ban className="w-4 h-4 mr-2" />Set Offline</>
                : <><CheckCircle className="w-4 h-4 mr-2" />Set Available</>}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Profile card */}
      <Card className="border-slate-200">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <Avatar className="w-20 h-20 shrink-0">
              <AvatarFallback className="text-2xl bg-amber-50 text-amber-700 font-bold">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <InfoField label="Full Name" value={boda.name} />
              <InfoField label="Phone" value={boda.phone} icon={<Phone className="w-3 h-3" />} mono />
              <InfoField label="Plate Number" value={plate} icon={<Bike className="w-3 h-3" />} mono />
              {boda.currentLat && boda.currentLng && (
                <InfoField
                  label="Last Location"
                  value={`${boda.currentLat.toFixed(5)}, ${boda.currentLng.toFixed(5)}`}
                  icon={<MapPin className="w-3 h-3" />}
                  mono
                />
              )}
              <InfoField label="Last Updated" value={formatRelativeTime(boda.lastUpdated)} />
              {boda.createdAt && <InfoField label="Joined" value={formatDateTime(boda.createdAt)} />}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary flex items-center justify-center gap-1">
                <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                {boda.rating?.toFixed(1) ?? "—"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">Rating</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground">{boda.totalRatings ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">Reviews</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground">{boda.totalRides ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">Total Rides</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground">{formatUGX(totalEarnings)}</p>
              <p className="text-xs text-muted-foreground mt-1">Earnings</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ride history */}
      <Tabs defaultValue="history">
        <TabsList>
          <TabsTrigger value="history">Ride History ({rideHistory.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="history" className="mt-4">
          <Card className="border-slate-200">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Completed</TableHead>
                    <TableHead>Passenger</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>Distance</TableHead>
                    <TableHead className="text-right">Rating</TableHead>
                    <TableHead className="text-right">Fare</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rideHistory.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No ride history yet.</TableCell>
                    </TableRow>
                  ) : (
                    rideHistory.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDateTime(r.completedAt)}
                        </TableCell>
                        <TableCell className="font-medium text-sm">{r.passengerName || "—"}</TableCell>
                        <TableCell className="text-xs">
                          <div className="truncate max-w-[200px]">{r.pickupName} → {r.dropoffName}</div>
                        </TableCell>
                        <TableCell className="text-sm">{r.distanceKm ? `${r.distanceKm} km` : "—"}</TableCell>
                        <TableCell className="text-right">
                          {r.rating ? (
                            <span className="flex items-center justify-end gap-1 text-sm">
                              <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />{r.rating}
                            </span>
                          ) : "—"}
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium">{formatUGX(r.fareUGX)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function InfoField({ label, value, icon, mono }: { label: string; value?: string | null; icon?: React.ReactNode; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">{label}</p>
      <p className={`text-sm text-slate-800 flex items-center gap-1 ${mono ? "font-mono" : ""}`}>
        {icon}{value || "—"}
      </p>
    </div>
  );
}
