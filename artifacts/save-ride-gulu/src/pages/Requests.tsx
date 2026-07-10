import { useState, useMemo } from "react";
import { Link } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Search, ChevronRight, MapPin, Trash2, Loader2 } from "lucide-react";
import { formatUGX, formatRelativeTime, requestStatusVariant, REQUEST_ACTIVE } from "@/lib/utils";
import { useAllRequests, deleteRequest } from "@/lib/firebase-hooks";
import { useToast } from "@/hooks/use-toast";

const TABS = [
  { key: "all",       label: "All" },
  { key: "pending",   label: "Pending" },
  { key: "active",    label: "Active" },
  { key: "completed", label: "Successful" },
  { key: "cancelled", label: "Cancelled" },
] as const;

function filterByTab(requests: ReturnType<typeof useAllRequests>["requests"], tab: string) {
  if (tab === "all") return requests;
  if (tab === "active") return requests.filter((r) => REQUEST_ACTIVE.has(r.status) && r.status !== "pending");
  return requests.filter((r) => r.status === tab);
}

const STATUS_BADGE_LABEL: Record<string, string> = {
  pending: "Pending",
  boda_found: "Rider Coming",
  arriving: "Arriving",
  onride: "On Ride",
  ending: "Ending",
  completed: "Successful",
  cancelled: "Cancelled",
};

export default function RequestsList() {
  const [tab, setTab] = useState<string>("all");
  const [search, setSearch] = useState("");
  const { requests, loading } = useAllRequests();
  const { toast } = useToast();
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteRequest(deleteTarget);
      toast({ title: "Request deleted" });
      setDeleteTarget(null);
    } catch (e: any) {
      toast({ title: "Failed to delete request", description: e?.message ?? "Unknown error", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  const tabFiltered = useMemo(() => filterByTab(requests, tab), [requests, tab]);

  const displayed = useMemo(() => {
    const q = search.toLowerCase();
    return q
      ? tabFiltered.filter(
          (r) =>
            r.passengerName?.toLowerCase().includes(q) ||
            r.passengerPhone?.includes(q) ||
            r.pickupName?.toLowerCase().includes(q) ||
            r.dropoffName?.toLowerCase().includes(q)
        )
      : tabFiltered;
  }, [tabFiltered, search]);

  const counts = useMemo(() => ({
    all:       requests.length,
    pending:   requests.filter((r) => r.status === "pending").length,
    active:    requests.filter((r) => REQUEST_ACTIVE.has(r.status) && r.status !== "pending").length,
    completed: requests.filter((r) => r.status === "completed").length,
    cancelled: requests.filter((r) => r.status === "cancelled").length,
  }), [requests]);

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Ride Requests</h2>
          <p className="text-muted-foreground mt-0.5 text-sm">Live dispatch board — updates in real time.</p>
        </div>
        <div className="relative w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search passenger or location…"
            className="pl-9 glass rounded-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col min-h-0">
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t.key} value={t.key} className="gap-1.5">
              {t.label}
              <span className="ml-1 bg-purple/15 text-primary rounded-full text-[10px] font-bold px-1.5 py-0.5 leading-none">
                {counts[t.key]}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>

        {TABS.map((t) => (
          <TabsContent key={t.key} value={t.key} className="flex-1 mt-4 min-h-0">
            <div className="rounded-2xl glass card-float overflow-auto h-full">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-white/80 backdrop-blur">
                  <TableRow>
                    <TableHead>Passenger</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>Rider</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Fare</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead />
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 8 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 9 }).map((__, j) => (
                          <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : displayed.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                        {search ? "No requests match your search." : `No ${t.label.toLowerCase()} requests.`}
                      </TableCell>
                    </TableRow>
                  ) : (
                    displayed.map((r) => (
                      <TableRow key={r.id} className="cursor-pointer hover:bg-purple/5">
                        <TableCell>
                          <Link href={`/requests/${r.id}`} className="block">
                            <div className="font-semibold text-foreground text-sm">{r.passengerName || "—"}</div>
                            <div className="font-mono text-xs text-muted-foreground">{r.passengerPhone}</div>
                          </Link>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-start gap-1 text-xs max-w-[200px]">
                            <MapPin className="w-3 h-3 text-green-600 shrink-0 mt-0.5" />
                            <div>
                              <div className="text-foreground truncate">{r.pickupName}</div>
                              <div className="text-muted-foreground truncate">→ {r.dropoffName}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {r.assignedDriver ? (
                            <div>
                              <div className="font-medium text-foreground">{r.assignedDriver.name}</div>
                              <span className="bg-yellow/20 border border-yellow/60 text-yellow-800 font-mono font-bold px-1.5 py-0 rounded text-[10px]">
                                {r.assignedDriver.plate}
                              </span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground italic text-xs">Unassigned</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={requestStatusVariant(r.status)} className="text-[10px] uppercase whitespace-nowrap">
                            {STATUS_BADGE_LABEL[r.status] || r.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm capitalize">{r.payment || "—"}</TableCell>
                        <TableCell className="text-right font-mono font-semibold text-sm">{formatUGX(r.fareUGX)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatRelativeTime(r.createdAt)}</TableCell>
                        <TableCell>
                          {!REQUEST_ACTIVE.has(r.status) && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-red-600 hover:bg-red-50 h-8 w-8"
                              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setDeleteTarget(r.id); }}
                              title="Delete request"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </TableCell>
                        <TableCell>
                          <Link href={`/requests/${r.id}`} className="text-muted-foreground hover:text-primary">
                            <ChevronRight className="w-4 h-4" />
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        ))}
      </Tabs>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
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
