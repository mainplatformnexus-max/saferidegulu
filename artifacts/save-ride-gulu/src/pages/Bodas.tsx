import { useState, useMemo } from "react";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Search, ChevronRight, Star, UserPlus } from "lucide-react";
import { formatRelativeTime, bodaStatusLabel, initialsOf } from "@/lib/utils";
import { useAllBodas } from "@/lib/firebase-hooks";

function bodaStatusVariant(status: string): "active" | "suspended" | "outline" {
  if (status === "available" || status === "on_ride") return "active";
  return "suspended";
}

export default function BodasList() {
  const [search, setSearch] = useState("");
  const { bodas, loading } = useAllBodas();

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return q
      ? bodas.filter(
          (b) =>
            b.name?.toLowerCase().includes(q) ||
            b.phone?.includes(q) ||
            b.plate?.toLowerCase().includes(q)
        )
      : bodas;
  }, [bodas, search]);

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Rider Fleet</h2>
          <p className="text-muted-foreground mt-0.5 text-sm">{bodas.length} registered · manage boda/vehicle riders.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search name, phone or plate…"
              className="pl-9 glass rounded-xl"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Link href="/bodas/new">
            <Button className="gradient-purple-pink text-white border-0 rounded-xl shadow-md shadow-purple/25 gap-2">
              <UserPlus className="w-4 h-4" /> Register New Rider
            </Button>
          </Link>
        </div>
      </div>

      <div className="rounded-2xl glass card-float flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-white/80 backdrop-blur">
              <TableRow>
                <TableHead>Driver</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead>Plate</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Rating</TableHead>
                <TableHead className="text-right">Total Rides</TableHead>
                <TableHead>Last Updated</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 8 }).map((__, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    {search ? "No riders match your search." : "No riders registered yet."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((b) => (
                  <TableRow key={b.bodaId} className="cursor-pointer hover:bg-purple/5">
                    <TableCell>
                      <Link href={`/bodas/${b.bodaId}`} className="flex items-center gap-3 group">
                        <div className="relative">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="text-xs gradient-blue-purple text-white font-semibold">
                              {initialsOf(b.name)}
                            </AvatarFallback>
                          </Avatar>
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                              b.status === "available" ? "bg-green-500" :
                              b.status === "on_ride" ? "bg-blue-500" : "bg-slate-300"
                            }`}
                          />
                        </div>
                        <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                          {b.name || "Unknown"}
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground capitalize">{b.vehicleType || "—"}</TableCell>
                    <TableCell>
                      <span className="bg-yellow/20 border border-yellow/60 text-yellow-800 font-mono font-bold px-2 py-0.5 rounded-md text-xs">
                        {b.plate || b.bodaId.replace(/_/g, " ")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={bodaStatusVariant(b.status)} className="text-[10px] uppercase">
                        {bodaStatusLabel(b.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="flex items-center justify-end gap-1 font-medium">
                        <Star className="w-3.5 h-3.5 text-yellow fill-yellow" />
                        {b.rating?.toFixed(1) ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-semibold">{b.totalRides ?? 0}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatRelativeTime(b.lastUpdated)}</TableCell>
                    <TableCell>
                      <Link href={`/bodas/${b.bodaId}`} className="text-muted-foreground hover:text-primary">
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
