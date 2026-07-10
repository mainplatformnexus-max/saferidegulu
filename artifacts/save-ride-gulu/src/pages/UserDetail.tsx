import { useParams, Link } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Phone, Mail, Wallet as WalletIcon, MoreVertical, Ban, CheckCircle, MapPin } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatUGX, formatDateTime, formatRelativeTime, requestStatusVariant } from "@/lib/utils";
import { useUser, useUserActivities, useUserTransactions, updateUserStatus } from "@/lib/firebase-hooks";

const ACTIVITY_ICON: Record<string, string> = {
  registered: "👤", login: "🔑", logout: "🚪",
  ride_requested: "📍", ride_completed: "✅", ride_cancelled: "❌", ride_rated: "⭐",
};

export default function UserDetail() {
  const { id } = useParams<{ id: string }>();
  const uid = id || "";
  const { user, loading } = useUser(uid);
  const { activities, loading: lAct } = useUserActivities(uid);
  const { transactions, loading: lTxn } = useUserTransactions(uid);
  const [toggling, setToggling] = useState(false);

  const handleStatusToggle = async () => {
    if (!user) return;
    setToggling(true);
    try {
      await updateUserStatus(uid, user.accountStatus === "active" ? "suspended" : "active");
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <div className="space-y-6"><Skeleton className="h-[400px] w-full" /></div>;
  if (!user) return <div className="p-8 text-center text-muted-foreground">User not found.</div>;

  const initials = user.name?.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "?";

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/users" className="p-2 -ml-2 rounded-full hover:bg-slate-100 text-slate-500 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-3">
            Customer Profile
            <Badge variant={user.accountStatus === "active" ? "active" : "suspended"} className="uppercase">
              {user.accountStatus || "active"}
            </Badge>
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
              className={user.accountStatus === "active" ? "text-red-600" : "text-green-600"}
            >
              {user.accountStatus === "active"
                ? <><Ban className="w-4 h-4 mr-2" />Suspend User</>
                : <><CheckCircle className="w-4 h-4 mr-2" />Activate User</>}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Profile card */}
      <Card className="border-slate-200">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <Avatar className="w-20 h-20 shrink-0">
              <AvatarFallback className="text-2xl bg-primary/10 text-primary font-bold">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <InfoField label="Full Name" value={user.name} />
              <InfoField label="Phone" value={user.phone} icon={<Phone className="w-3 h-3" />} mono />
              <InfoField label="Email" value={user.email} icon={<Mail className="w-3 h-3" />} />
              <InfoField label="Platform" value={user.platform} />
              <InfoField label="Joined" value={formatDateTime(user.createdAt)} />
              <InfoField label="Last Seen" value={formatRelativeTime(user.lastSeen)} />
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{user.totalRides ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">Total Rides</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground">{formatUGX(user.totalSpent ?? 0)}</p>
              <p className="text-xs text-muted-foreground mt-1">Total Spent</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground flex items-center justify-center gap-1">
                <WalletIcon className="w-5 h-5 text-muted-foreground" />{formatUGX(user.wallet ?? 0)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">Wallet Balance</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="transactions">
        <TabsList>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="activity">Activity Log</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="mt-4">
          <Card className="border-slate-200">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lTxn ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-4 w-full" /></TableCell></TableRow>
                    ))
                  ) : transactions.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No transactions yet.</TableCell></TableRow>
                  ) : (
                    transactions.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatDateTime(t.createdAt)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px] uppercase font-mono">{t.type}</Badge>
                        </TableCell>
                        <TableCell className="text-xs">
                          {t.pickupName && t.dropoffName ? (
                            <span className="text-slate-600">{t.pickupName} → {t.dropoffName}</span>
                          ) : t.driverName ? (
                            <span className="text-slate-500">Driver: {t.driverName}</span>
                          ) : "—"}
                        </TableCell>
                        <TableCell className="text-xs capitalize">{t.payment || "—"}</TableCell>
                        <TableCell className="text-right font-mono font-semibold">{formatUGX(t.amount)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <Card className="border-slate-200">
            <CardContent className="pt-4">
              {lAct ? (
                <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
              ) : activities.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No activity recorded.</div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {activities.map((act) => (
                    <li key={act.id} className="flex items-start gap-3 py-3">
                      <span className="text-lg leading-none mt-0.5">{ACTIVITY_ICON[act.type] ?? "📋"}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-800 leading-snug">{act.description}</p>
                        {act.fareUGX && (
                          <p className="text-xs text-muted-foreground mt-0.5 font-mono">{formatUGX(act.fareUGX)}</p>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">{formatRelativeTime(act.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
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
