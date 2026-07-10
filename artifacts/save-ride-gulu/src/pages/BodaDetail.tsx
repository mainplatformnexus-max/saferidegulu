import { useParams, Link, useLocation } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Phone, Star, MapPin, Bike, MoreVertical, Ban, CheckCircle, IdCard, Cake, Home, FileBadge, ImageIcon, Trash2, Loader2, FileText } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatUGX, formatDateTime, formatRelativeTime, bodaStatusLabel, initialsOf } from "@/lib/utils";
import { useBoda, updateBodaStatus, useAllRequests, deriveBodaLocation, deleteBoda, type FbBodaRideHistory } from "@/lib/firebase-hooks";
import { useToast } from "@/hooks/use-toast";

export default function BodaDetail() {
  const { id } = useParams<{ id: string }>();
  const bodaId = id || "";
  const { boda, loading } = useBoda(bodaId);
  const { requests } = useAllRequests();
  const [toggling, setToggling] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const handleStatusToggle = async () => {
    if (!boda) return;
    setToggling(true);
    try {
      await updateBodaStatus(bodaId, boda.status === "offline" ? "available" : "offline");
    } finally {
      setToggling(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteBoda(bodaId);
      toast({ title: "Rider deleted", description: `${boda?.name || "Rider"} has been removed.` });
      navigate("/bodas");
    } catch (e: any) {
      toast({ title: "Failed to delete rider", description: e?.message ?? "Unknown error", variant: "destructive" });
      setDeleting(false);
    }
  };

  if (loading) return <div className="space-y-6"><Skeleton className="h-[400px] w-full rounded-2xl" /></div>;
  if (!boda) return <div className="p-8 text-center text-muted-foreground">Rider not found.</div>;

  const plate = boda.plate || boda.bodaId.replace(/_/g, " ");

  const rideHistory: (FbBodaRideHistory & { id: string })[] = boda.rideHistory
    ? Object.entries(boda.rideHistory)
        .map(([rid, r]) => ({ ...r, id: rid }))
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
    : [];

  const totalEarnings = rideHistory.reduce((s, r) => s + (r.fareUGX ?? 0), 0);
  const location = deriveBodaLocation(boda, requests);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-4">
          <Link href="/bodas" className="p-2 -ml-2 rounded-full hover:bg-purple/10 text-muted-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h2 className="text-xl font-extrabold tracking-tight text-foreground flex items-center gap-3">
            Rider Profile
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
        <div className="flex items-center gap-2">
          <Link href="/map">
            <Button variant="outline" className="rounded-xl gap-2"><MapPin className="w-4 h-4" /> View on Map</Button>
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-xl"><MoreVertical className="w-4 h-4" /></Button>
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
              <DropdownMenuItem onClick={() => setDeleteOpen(true)} className="text-red-600">
                <Trash2 className="w-4 h-4 mr-2" />Delete Rider
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <div className="lg:col-span-2 space-y-6">
      {/* Profile card */}
      <Card className="border-card-border card-float overflow-hidden">
        <div className="h-16 gradient-blue-purple" />
        <CardContent className="pt-0 pb-6 -mt-8">
              <div className="flex flex-col sm:flex-row items-start gap-6">
                {boda.photoUrl ? (
                  <img
                    src={boda.photoUrl}
                    alt={boda.name}
                    className="w-20 h-20 shrink-0 rounded-full object-cover ring-4 ring-white"
                  />
                ) : (
                  <Avatar className="w-20 h-20 shrink-0 ring-4 ring-white">
                    <AvatarFallback className="text-2xl gradient-blue-purple text-white font-bold">{initialsOf(boda.name)}</AvatarFallback>
                  </Avatar>
                )}
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-8">
                  <InfoField label="Full Name" value={boda.name} />
                  <InfoField label="Phone" value={boda.phone} icon={<Phone className="w-3 h-3" />} mono />
                  <InfoField label="National ID" value={boda.nationalId} icon={<IdCard className="w-3 h-3" />} mono />
                  <InfoField label="Date of Birth" value={boda.dateOfBirth} icon={<Cake className="w-3 h-3" />} />
                  <InfoField label="Driving/Riding Permit" value={boda.licenseNumber} icon={<FileBadge className="w-3 h-3" />} mono />
                  <InfoField label="Home Address" value={boda.homeAddress} icon={<Home className="w-3 h-3" />} />
                  <InfoField label="Vehicle Type" value={boda.vehicleType} icon={<Bike className="w-3 h-3" />} />
                  <InfoField label="Vehicle / Plate Number" value={plate} mono />
                  {location && (
                    <InfoField
                      label={location.source === "live" ? "Live Location" : "Last Known Location"}
                      value={`${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`}
                      icon={<MapPin className="w-3 h-3" />}
                      mono
                    />
                  )}
                  <InfoField label="Last Updated" value={formatRelativeTime(boda.lastUpdated)} />
                  {boda.createdAt && <InfoField label="Joined" value={formatDateTime(boda.createdAt)} />}
                </div>
              </div>
              {location ? (
                <div className="mt-3 flex items-center gap-2">
                  <a
                    href={`https://www.google.com/maps?q=${location.lat},${location.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Open in Google Maps
                  </a>
                  <span className="text-[10px] text-muted-foreground">
                    {location.source === "live" ? `Reported ${formatRelativeTime(location.at)}` : `From their last assigned ride · ${formatRelativeTime(location.at)}`}
                  </span>
                </div>
              ) : (
                <p className="mt-3 text-xs text-muted-foreground">No location reported yet — this appears once the rider app sends GPS or they complete a ride.</p>
              )}

              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-border">
                <div className="text-center">
                  <p className="text-2xl font-extrabold text-primary flex items-center justify-center gap-1">
                    <Star className="w-5 h-5 text-yellow fill-yellow" />
                    {boda.rating?.toFixed(1) ?? "—"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Rating</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-extrabold text-foreground">{boda.totalRatings ?? 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">Reviews</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-extrabold text-foreground">{boda.totalRides ?? 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">Total Rides</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-extrabold text-foreground">{formatUGX(totalEarnings)}</p>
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
              <Card className="border-card-border card-float">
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
                                  <Star className="w-3 h-3 text-yellow fill-yellow" />{r.rating}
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

      {/* Documents */}
      <Card className="border-card-border card-float">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="w-4 h-4" /> Documents & Photos
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <DocPair
            label="National ID"
            docs={[
              { label: "Front", url: boda.nationalIdFrontUrl },
              { label: "Back", url: boda.nationalIdBackUrl },
            ]}
          />
          <DocPair
            label="Riding Permit"
            docs={[
              { label: "Front", url: boda.permitFrontUrl },
              { label: "Back", url: boda.permitBackUrl },
            ]}
          />
        </CardContent>
      </Card>
      </div>

      <AlertDialog open={deleteOpen} onOpenChange={(open) => !deleting && setDeleteOpen(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this rider?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes {boda.name}'s profile, documents and ride history. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {deleting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Deleting…</> : "Delete Rider"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function InfoField({ label, value, icon, mono }: { label: string; value?: string | null; icon?: React.ReactNode; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">{label}</p>
      <p className={`text-sm text-foreground flex items-center gap-1 ${mono ? "font-mono" : ""}`}>
        {icon}{value || "—"}
      </p>
    </div>
  );
}

/** Shows a labeled pair of document images (front/back) at a real ID-card aspect ratio, side by side. */
function DocPair({ label, docs }: { label: string; docs: { label: string; url?: string | null }[] }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">{label}</p>
      <div className="grid grid-cols-2 gap-3">
        {docs.map((doc) => (
          <div key={doc.label}>
            {doc.url ? (
              <a
                href={doc.url}
                target="_blank"
                rel="noreferrer"
                className="block rounded-xl overflow-hidden border border-border aspect-[1.586/1] group bg-muted"
              >
                <img
                  src={doc.url}
                  alt={`${label} ${doc.label}`}
                  className="w-full h-full object-cover group-hover:opacity-90 transition-opacity"
                />
              </a>
            ) : (
              <div className="flex flex-col items-center justify-center aspect-[1.586/1] rounded-xl border-2 border-dashed border-border text-muted-foreground">
                <ImageIcon className="w-5 h-5 mb-1" />
                <span className="text-[10px]">Not uploaded</span>
              </div>
            )}
            <p className="text-[10px] text-center text-muted-foreground mt-1">{doc.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
