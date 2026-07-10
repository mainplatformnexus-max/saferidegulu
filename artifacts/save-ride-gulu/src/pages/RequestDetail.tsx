import { useParams, Link } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { MapPin, ArrowLeft, Clock, Banknote, User, Bike, CheckCircle2, XCircle, Star, Loader2 } from "lucide-react";
import { formatUGX, formatDateTime, formatRelativeTime, requestStatusVariant } from "@/lib/utils";
import { useRequest, useBodaForRequest, useAllBodas, assignBodaToRequest } from "@/lib/firebase-hooks";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  boda_found: "Boda Found",
  arriving: "Arriving",
  onride: "On Ride",
  ending: "Ending",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const requestId = id || "";
  const { request, loading } = useRequest(requestId);
  const { boda: assignedBoda, loading: lBoda } = useBodaForRequest(request?.bodaId);
  const { bodas } = useAllBodas();
  const [assigning, setAssigning] = useState(false);
  const [selectedBodaId, setSelectedBodaId] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const availableBodas = bodas.filter((b) => b.status === "available");

  const handleAssign = async () => {
    const boda = bodas.find((b) => b.bodaId === selectedBodaId);
    if (!boda) return;
    setAssigning(true);
    try {
      await assignBodaToRequest(requestId, {
        bodaId: boda.bodaId,
        name: boda.name,
        phone: boda.phone,
        plate: boda.plate || boda.bodaId.replace(/_/g, " "),
      });
      setDialogOpen(false);
    } finally {
      setAssigning(false);
    }
  };

  if (loading) return <div className="space-y-6"><Skeleton className="h-[400px] w-full" /></div>;
  if (!request) return <div className="p-8 text-center text-muted-foreground">Request not found.</div>;

  const canAssign = request.status === "pending" || request.status === "boda_found";

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-4">
          <Link href="/requests" className="p-2 -ml-2 rounded-full hover:bg-slate-100 text-slate-500 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-3">
              Request Details
              <Badge variant={requestStatusVariant(request.status)} className="uppercase text-xs tracking-wider">
                {STATUS_LABEL[request.status] || request.status}
              </Badge>
            </h2>
            <div className="text-sm font-mono text-muted-foreground mt-1">ID: {request.id}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {canAssign && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                  <Bike className="w-4 h-4 mr-2" />
                  {request.assignedDriver ? "Reassign Boda" : "Assign Boda"}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Assign a Boda</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground mb-4">
                  Select an available boda driver for this ride. The rider app will be notified immediately.
                </p>
                {availableBodas.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground">No available bodas right now.</div>
                ) : (
                  <div className="space-y-4">
                    <Select value={selectedBodaId} onValueChange={setSelectedBodaId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a driver…" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableBodas.map((b) => (
                          <SelectItem key={b.bodaId} value={b.bodaId}>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{b.name}</span>
                              <span className="text-muted-foreground font-mono text-xs">
                                {b.plate || b.bodaId.replace(/_/g, " ")}
                              </span>
                              <span className="text-yellow-600 text-xs flex items-center gap-0.5">
                                <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" />{b.rating?.toFixed(1)}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      className="w-full"
                      disabled={!selectedBodaId || assigning}
                      onClick={handleAssign}
                    >
                      {assigning ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Assigning…</> : "Confirm Assignment"}
                    </Button>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          )}
          <div className="text-right">
            <div className="text-sm font-medium text-slate-900">{formatDateTime(request.createdAt)}</div>
            <div className="text-xs text-muted-foreground">{formatRelativeTime(request.createdAt)}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left column */}
        <div className="space-y-6">
          {/* Customer */}
          <Card className="border-slate-200">
            <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50 rounded-t-lg">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-slate-800">
                <User className="w-4 h-4" /> Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-2">
              <Link href={`/users/${request.passengerId}`} className="font-bold text-lg text-slate-900 hover:text-primary transition-colors block">
                {request.passengerName}
              </Link>
              <p className="font-mono text-sm text-slate-600">{request.passengerPhone}</p>
              {request.payment && (
                <Badge variant="outline" className="text-xs capitalize">{request.payment} payment</Badge>
              )}
              {request.passengerRating && (
                <div className="flex items-center gap-1 text-sm">
                  <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                  <span className="font-semibold">{request.passengerRating}</span>
                  <span className="text-muted-foreground">/ 5</span>
                  {request.passengerComment && (
                    <span className="text-muted-foreground ml-2 italic">"{request.passengerComment}"</span>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Boda */}
          <Card className="border-slate-200">
            <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50 rounded-t-lg">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-slate-800">
                <Bike className="w-4 h-4" /> Assigned Boda
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {lBoda ? (
                <Skeleton className="h-12 w-full" />
              ) : request.assignedDriver ? (
                <div className="space-y-2">
                  <Link href={`/bodas/${request.bodaId}`} className="font-bold text-lg text-slate-900 hover:text-primary transition-colors block">
                    {request.assignedDriver.name}
                  </Link>
                  <p className="font-mono text-sm text-slate-600">{request.assignedDriver.phone}</p>
                  <span className="bg-yellow-100 border border-yellow-400 text-yellow-900 font-mono font-bold px-2 py-0.5 rounded text-xs inline-block">
                    {request.assignedDriver.plate}
                  </span>
                  {assignedBoda && (
                    <div className="flex items-center gap-1 text-sm text-slate-600">
                      <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                      {assignedBoda.rating?.toFixed(1)} · {assignedBoda.totalRides} rides
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-4 text-slate-500 italic">No boda assigned yet.</div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Route */}
          <Card className="border-slate-200">
            <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50 rounded-t-lg">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-slate-800">
                <MapPin className="w-4 h-4" /> Route
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 relative">
              <div className="absolute left-7 top-8 bottom-8 w-0.5 bg-slate-200 z-0" />
              <div className="flex items-start gap-4 mb-6 relative z-10">
                <div className="w-6 h-6 rounded-full bg-green-100 border-2 border-green-600 flex items-center justify-center text-[10px] font-bold text-green-700 shrink-0 mt-0.5">A</div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Pickup</div>
                  <div className="font-medium text-slate-900 leading-snug">{request.pickupName}</div>
                  {request.pickupLat && request.pickupLng && (
                    <div className="text-[10px] font-mono text-slate-400 mt-1">{request.pickupLat.toFixed(5)}, {request.pickupLng.toFixed(5)}</div>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-4 relative z-10">
                <div className="w-6 h-6 rounded-full bg-red-100 border-2 border-red-600 flex items-center justify-center text-[10px] font-bold text-red-700 shrink-0 mt-0.5">B</div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Dropoff</div>
                  <div className="font-medium text-slate-900 leading-snug">{request.dropoffName}</div>
                  {request.dropoffAddr && <div className="text-xs text-slate-500 mt-0.5">{request.dropoffAddr}</div>}
                  {request.dropoffLat && request.dropoffLng && (
                    <div className="text-[10px] font-mono text-slate-400 mt-1">{request.dropoffLat.toFixed(5)}, {request.dropoffLng.toFixed(5)}</div>
                  )}
                </div>
              </div>
              {(request.distanceKm || request.etaMins) && (
                <div className="mt-6 pt-4 border-t border-slate-100 flex justify-between text-sm">
                  {request.distanceKm && <div><span className="text-muted-foreground">Distance</span> <span className="font-medium">{request.distanceKm} km</span></div>}
                  {request.etaMins && <div><span className="text-muted-foreground">ETA</span> <span className="font-medium">{request.etaMins} min</span></div>}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Fare */}
          <Card className="border-slate-200">
            <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50 rounded-t-lg">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-slate-800">
                <Banknote className="w-4 h-4" /> Fare
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Fare</span>
                <span className="font-mono text-2xl font-bold text-primary">{formatUGX(request.fareUGX)}</span>
              </div>
              {request.durationSec && (
                <div className="flex justify-between text-sm mt-3 pt-3 border-t border-slate-100">
                  <span className="text-muted-foreground">Duration</span>
                  <span className="font-medium">{Math.round(request.durationSec / 60)} min</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Timeline */}
      <Card className="border-slate-200">
        <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50 rounded-t-lg">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-slate-800">
            <Clock className="w-4 h-4" /> Timeline
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between text-sm">
            {[
              { label: "Requested", ts: request.requestedAt || request.createdAt, always: true },
              { label: "Assigned",  ts: request.assignedAt,  always: false },
              { label: "Picked Up", ts: request.pickedUpAt,  always: false },
              { label: request.status === "cancelled" ? "Cancelled" : "Completed",
                ts: request.completedAt || request.cancelledAt,
                always: false,
                icon: request.status === "cancelled" ? XCircle : CheckCircle2,
              },
            ].map((step, i, arr) => (
              <div key={i} className="flex items-center flex-1">
                <div className={`text-center ${step.ts || step.always ? "" : "opacity-40"}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center mx-auto mb-2 ${
                    step.ts ? (step.label === "Cancelled" ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600")
                    : "bg-slate-100 text-slate-400"
                  }`}>
                    {step.icon ? <step.icon className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                  </div>
                  <div className="font-medium text-slate-900 whitespace-nowrap">{step.label}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {step.ts ? formatDateTime(step.ts) : "--"}
                  </div>
                </div>
                {i < arr.length - 1 && <div className="flex-1 h-px bg-slate-200 mx-4" />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
