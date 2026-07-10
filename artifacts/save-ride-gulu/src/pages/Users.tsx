import { useState, useMemo } from "react";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, ChevronRight } from "lucide-react";
import { formatUGX, formatRelativeTime } from "@/lib/utils";
import { useAllUsers } from "@/lib/firebase-hooks";

export default function UsersList() {
  const [search, setSearch] = useState("");
  const { users, loading } = useAllUsers();

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return q
      ? users.filter((u) => u.name?.toLowerCase().includes(q) || u.phone?.includes(q))
      : users;
  }, [users, search]);

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Customers</h2>
          <p className="text-muted-foreground mt-1">Manage rider accounts and balances.</p>
        </div>
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search name or phone…"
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
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Rides</TableHead>
                <TableHead className="text-right">Total Spent</TableHead>
                <TableHead>Last Seen</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((__, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    {search ? "No customers match your search." : "No customers found."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((u) => (
                  <TableRow key={u.uid} className="cursor-pointer hover:bg-slate-50">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                            {u.name?.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "?"}
                          </AvatarFallback>
                        </Avatar>
                        <Link href={`/users/${u.uid}`} className="font-medium text-slate-900 hover:text-primary transition-colors">
                          {u.name || "Unknown"}
                        </Link>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm text-slate-600">{u.phone}</TableCell>
                    <TableCell>
                      <Badge variant={u.accountStatus === "active" ? "active" : "suspended"} className="uppercase text-[10px]">
                        {u.accountStatus || "active"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">{u.totalRides ?? 0}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{formatUGX(u.totalSpent ?? 0)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatRelativeTime(u.lastSeen)}</TableCell>
                    <TableCell>
                      <Link href={`/users/${u.uid}`} className="text-muted-foreground hover:text-primary">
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
