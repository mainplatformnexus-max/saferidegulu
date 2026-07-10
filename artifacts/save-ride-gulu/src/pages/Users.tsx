import { useState, useMemo } from "react";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, ChevronRight } from "lucide-react";
import { formatUGX, formatRelativeTime, initialsOf } from "@/lib/utils";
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
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Customers</h2>
          <p className="text-muted-foreground mt-0.5 text-sm">{users.length} registered · manage accounts and balances.</p>
        </div>
        <div className="relative w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search name or phone…"
            className="pl-9 glass rounded-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-2xl glass card-float flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-white/80 backdrop-blur">
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Home Address</TableHead>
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
                    {Array.from({ length: 8 }).map((__, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    {search ? "No customers match your search." : "No customers found."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((u) => (
                  <TableRow key={u.uid} className="cursor-pointer hover:bg-purple/5">
                    <TableCell>
                      <Link href={`/users/${u.uid}`} className="flex items-center gap-3 group">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="text-xs gradient-purple-pink text-white font-semibold">
                            {initialsOf(u.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                          {u.name || "Unknown"}
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">{u.phone}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[180px] truncate">{u.homeAddress || "—"}</TableCell>
                    <TableCell>
                      <Badge variant={u.accountStatus === "active" ? "active" : "suspended"} className="uppercase text-[10px]">
                        {u.accountStatus || "active"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold">{u.totalRides ?? 0}</TableCell>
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
