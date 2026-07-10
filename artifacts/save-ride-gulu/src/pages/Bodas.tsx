import { useState, useMemo } from "react";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, ChevronRight, Star } from "lucide-react";
import { formatRelativeTime, bodaStatusLabel } from "@/lib/utils";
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Boda Fleet</h2>
          <p className="text-muted-foreground mt-1">Manage registered motorcycle drivers.</p>
        </div>
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search name, phone or plate…"
            className="pl-9 bg-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="border rounded-md bg-white flex-1 flex flex-col min-h-0 overflow-hidden shadow-sm">
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 shadow-sm">
              <TableRow>
                <TableHead>Driver</TableHead>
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
                    {Array.from({ length: 7 }).map((__, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    {search ? "No bodas match your search." : "No bodas found."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((b) => (
                  <TableRow key={b.bodaId} className="cursor-pointer hover:bg-slate-50">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs bg-amber-50 text-amber-700 font-semibold">
                              {b.name?.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "?"}
                            </AvatarFallback>
                          </Avatar>
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                              b.status === "available" ? "bg-green-500" :
                              b.status === "on_ride" ? "bg-blue-500" : "bg-slate-300"
                            }`}
                          />
                        </div>
                        <Link href={`/bodas/${b.bodaId}`} className="font-medium text-slate-900 hover:text-primary transition-colors">
                          {b.name || "Unknown"}
                        </Link>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="bg-yellow-100 border border-yellow-400 text-yellow-900 font-mono font-bold px-2 py-0.5 rounded text-xs">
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
                        <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                        {b.rating?.toFixed(1) ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-medium">{b.totalRides ?? 0}</TableCell>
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
