import { useParams, Link } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { MapPin, ArrowLeft, Clock, Banknote, User, Bike, CheckCircle2, XCircle, Star, Loader2, Navigation, ExternalLink, Trash2 } from "lucide-react";
import { formatUGX, formatDateTime, formatRelativeTime, requestStatusVariant, REQUEST_ACTIVE } from "@/lib/utils";
import { useRequest, useBodaForRequest, useAllBodas, markRiderComing, deleteRequest } from "@/lib/firebase-hooks";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  boda_found: "Rider Coming",
  arriving: "Arriving",
  onride: "On Ride",
  ending: "Ending",
  completed: "Successful",
  cancelled: "Cancelled",
};

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const requestId = id || "";
  const { request, loading } = useRequest(requestId);
  const { boda: assignedBoda, loading: lBoda } = useBodaForRequest(request?.bodaId);
  const { bodas } = useAllBodas();
  const { toast } = useToast();
  const [assigning, setAssigning] = useState(false);
  const [selectedBodaId, setSelectedBodaId] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [, navigate] = useLocation();

  const availableBodas = bodas.filter((b) => b.status === "available");

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteRequest(requestId);
      toast({ title: "Request deleted" });
      navigate("/requests");
    } catch (e: any) {
      toast({ title: "Failed to delete request", description: e?.message ?? "Unknown error", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  const handleAssign = async () => {
    const boda = bodas.find((b) => b.bodaId === selectedBodaId);
    if (!boda) return;
    setAssigning(true);
    try {
      await markRiderComing(requestId, {
        bodaId: boda.bodaId,
        name: boda.name,
        phone: boda.phone,
        plate: boda.plate || boda.bodaId.replace(/_/g, " "),
      });
      toast({ title: "Rider is on the way", description: `${boda.name} has been notified and marked as coming.` });
      setDialogOpen(false);
    } finally {
      setAssigning(false);
    }
  };

  if (loading) return <div className="space-y-6"><Skeleton className="h-[400px] w-full rounded-2xl" /></div>;
  if (!request) return <div className="p-8 text-center text-muted-foreground">Request not found.</div>;

  const canAssign = request.status === "pending" || request.status === "boda_found";

  const mapUrl = request.pickupLat != null && request.pickupLng != null
    ? `https://www.google.com/maps?q=${request.pickupLat},${request.pickupLng}`
    : undefined;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-4 flex-wrap gap-3">
        <div className="flex items-center gap-4">
          <Link href="/requests" className="p-2 -ml-2 rounded-full hover:bg-purple/10 text-muted-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-foreground flex items-center gap-3">
              Request Details
              <Badge variant={requestStatusVariant(request.status)} className="uppercase text-xs tracking-wider">
                {STATUS_LABEL[request.status] || request.status}
              </Badge>
            </h2>
            <div className="text-sm font-mono text-muted-foreground mt-1">ID: {request.id}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {!REQUEST_ACTIVE.has(request.status) && (
            <Button
              variant="outline"
              className="rounded-xl gap-2 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="w-4 h-4" /> Delete Request
            </Button>
          )}
          {mapUrl && (
            <a href={mapUrl} target="_blank" rel="noreferrer">
              <Button variant="outline" className="rounded-xl gap-2"><ExternalLink className="w-4 h-4" /> Open in Map</Button>
            </a>
          )}
          {canAssign && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gradient-purple-pink text-white border-0 rounded-xl shadow-md shadow-purple/25 gap-2">
                  <Navigation className="w-4 h-4" />
                  {request.assignedDriver ? "Reassign Rider" : "Mark as Coming"}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Mark Rider as Coming</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground mb-4">
                  Select the rider who is coming for this customer. They'll be saved to this request so the customer's app shows the rider is on the way, live.
                </p>
                {availableBodas.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground">No available riders right now.</div>
                ) : (
                  <div className="space-y-4">
                    <Select value={selectedBodaId} onValueChange={setSelectedBodaId}>
                      <SelectTrigger className="rounded-xl">
                        <SelectValue placeholder="Choose a rider…" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableBodas.map((b) => (
                          <SelectItem key={b.bodaId} value={b.bodaId}>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{b.name}</span>
                              <span className="text-muted-foreground font-mono text-xs">
                                {b.plate || b.bodaId.replace(/_/g, " ")}
                              </span>
                              <span className="text-yellow-700 text-xs flex items-center gap-0.5">
                                <Star className="w-3 h-3 fill-yellow text-yellow" />{b.rating?.toFixed(1)}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      className="w-full gradient-purple-pink text-white border-0 rounded-xl"
                      disabled={!selectedBodaId || assigning}
                      onClick={handleAssign}
                    >
                      {assigning ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</> : "Confirm — Rider is Coming"}
                    </Button>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          )}
          <div className="text-right">
            <div className="text-sm font-medium text-foreground">{formatDateTime(request.createdAt)}</div>
            <div className="text-xs text-muted-foreground">{formatRelativeTime(request.createdAt)}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left column */}
        <div className="space-y-6">
          {/* Customer */}
          <Card className="border-card-border card-float">
            <CardHeader className="pb-3 border-b border-border bg-accent/40 rounded-t-2xl">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <User className="w-4 h-4" /> Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-2">
              <Link href={`/users/${request.passengerId}`} className="font-bold text-lg text-foreground hover:text-primary transition-colors block">
                {request.passengerName}
              </Link>
              <p className="font-mono text-sm text-muted-foreground">{request.passengerPhone}</p>
              {request.payment && (
                <Badge variant="outline" className="text-xs capitalize">{request.payment} payment</Badge>
              )}
              {request.passengerRating && (
                <div className="flex items-center gap-1 text-sm">
                  <Star className="w-4 h-4 text-yellow fill-yellow" />
                  <span className="font-semibold">{request.passengerRating}</span>
                  <span className="text-muted-foreground">/ 5</span>
                  {request.passengerComment && (
                    <span className="text-muted-foreground ml-2 italic">"{request.passengerComment}"</span>
                  )}
                </div>
              )}
              {request.pickupLat != null && request.pickupLng != null && (
                <div className="text-[10px] font-mono text-muted-foreground pt-1">
                  Live location: {request.pickupLat.toFixed(5)}, {request.pickupLng.toFixed(5)}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Boda */}
          <Card className="border-card-border card-float">
            <CardHeader className="pb-3 border-b border-border bg-accent/40 rounded-t-2xl">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Bike className="w-4 h-4" /> Rider Coming
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {lBoda ? (
                <Skeleton className="h-12 w-full" />
              ) : request.assignedDriver ? (
                <div className="space-y-2">
                  <Link href={`/bodas/${request.bodaId}`} className="font-bold text-lg text-foreground hover:text-primary transition-colors block">
                    {request.assignedDriver.name}
                  </Link>
                  <p className="font-mono text-sm text-muted-foreground">{request.assignedDriver.phone}</p>
                  <span className="bg-yellow/20 border border-yellow/60 text-yellow-800 font-mono font-bold px-2 py-0.5 rounded-md text-xs inline-block">
                    {request.assignedDriver.plate}
                  </span>
                  {assignedBoda && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Star className="w-3.5 h-3.5 text-yellow fill-yellow" />
                      {assignedBoda.rating?.toFixed(1)} · {assignedBoda.totalRides} rides
                    </div>
                  )}
                  {assignedBoda?.currentLat != null && assignedBoda?.currentLng != null && (
                    <div className="text-[10px] font-mono text-muted-foreground">
                      Live location: {assignedBoda.currentLat.toFixed(5)}, {assignedBoda.currentLng.toFixed(5)}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground italic">No rider marked as coming yet.</div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Route */}
          <Card className="border-card-border card-float">
            <CardHeader className="pb-3 border-b border-border bg-accent/40 rounded-t-2xl">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <MapPin className="w-4 h-4" /> Route
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 relative">
              <div className="absolute left-7 top-8 bottom-8 w-0.5 bg-border z-0" />
              <div className="flex items-start gap-4 mb-6 relative z-10">
                <div className="w-6 h-6 rounded-full bg-green-100 border-2 border-green-600 flex items-center justify-center text-[10px] font-bold text-green-700 shrink-0 mt-0.5">A</div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Pickup</div>
                  <div className="font-medium text-foreground leading-snug">{request.pickupName}</div>
                  {request.pickupLat != null && request.pickupLng != null && (
                    <div className="text-[10px] font-mono text-muted-foreground mt-1">{request.pickupLat.toFixed(5)}, {request.pickupLng.toFixed(5)}</div>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-4 relative z-10">
                <div className="w-6 h-6 rounded-full bg-red-100 border-2 border-red-600 flex items-center justify-center text-[10px] font-bold text-red-700 shrink-0 mt-0.5">B</div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Dropoff</div>
                  <div className="font-medium text-foreground leading-snug">{request.dropoffName}</div>
                  {request.dropoffAddr && <div className="text-xs text-muted-foreground mt-0.5">{request.dropoffAddr}</div>}
                  {request.dropoffLat != null && request.dropoffLng != null && (
                    <div className="text-[10px] font-mono text-muted-foreground mt-1">{request.dropoffLat.toFixed(5)}, {request.dropoffLng.toFixed(5)}</div>
                  )}
                </div>
              </div>
              {(request.distanceKm || request.etaMins) && (
                <div className="mt-6 pt-4 border-t border-border flex justify-between text-sm">
                  {request.distanceKm && <div><span className="text-muted-foreground">Distance</span> <span className="font-medium">{request.distanceKm} km</span></div>}
                  {request.etaMins && <div><span className="text-muted-foreground">ETA</span> <span className="font-medium">{request.etaMins} min</span></div>}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Fare */}
          <Card className="border-card-border card-float">
            <CardHeader className="pb-3 border-b border-border bg-accent/40 rounded-t-2xl">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Banknote className="w-4 h-4" /> Fare
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Fare</span>
                <span className="font-mono text-2xl font-extrabold text-primary">{formatUGX(request.fareUGX)}</span>
              </div>
              {request.durationSec && (
                <div className="flex justify-between text-sm mt-3 pt-3 border-t border-border">
                  <span className="text-muted-foreground">Duration</span>
                  <span className="font-medium">{Math.round(request.durationSec / 60)} min</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Timeline */}
      <Card className="border-card-border card-float">
        <CardHeader className="pb-3 border-b border-border bg-accent/40 rounded-t-2xl">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Clock className="w-4 h-4" /> Timeline
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between text-sm">
            {[
              { label: "Requested", ts: request.requestedAt || request.createdAt, always: true },
              { label: "Rider Coming",  ts: request.assignedAt,  always: false },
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
                    : "bg-muted text-muted-foreground"
                  }`}>
                    {step.icon ? <step.icon className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                  </div>
                  <div className="font-medium text-foreground whitespace-nowrap">{step.label}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {step.ts ? formatDateTime(step.ts) : "--"}
                  </div>
                </div>
                {i < arr.length - 1 && <div className="flex-1 h-px bg-border mx-4" />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this request?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the ride request record. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {deleting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Deleting…</> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
