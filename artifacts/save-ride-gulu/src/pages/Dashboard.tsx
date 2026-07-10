import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Users, Bike, Route, Wallet as WalletIcon, TrendingUp, Clock, Radio } from "lucide-react";
import { formatUGX, formatRelativeTime } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  useDashboardSummary,
  useDashboardRevenue,
  useDashboardBreakdown,
  useRecentActivities,
  usePlatformWallet,
  useAllBodas,
} from "@/lib/firebase-hooks";
import type { LucideIcon } from "lucide-react";

const ACTIVITY_ICON: Record<string, string> = {
  registered: "👤",
  login: "🔑",
  logout: "🚪",
  ride_requested: "📍",
  ride_completed: "✅",
  ride_cancelled: "❌",
  ride_rated: "⭐",
};

export default function Dashboard() {
  const summary = useDashboardSummary();
  const { revenueData, loading: lRev } = useDashboardRevenue();
  const breakdown = useDashboardBreakdown();
  const { activities, loading: lAct } = useRecentActivities(12);
  const { balance, loading: lWallet } = usePlatformWallet();
  const { bodas } = useAllBodas();

  const offlineBodas = bodas.filter((b) => b.status === "offline").length;

  const breakdownData = [
    { name: "Pending", value: breakdown.pending, color: "hsl(43 96% 56%)" },
    { name: "Active", value: breakdown.active, color: "hsl(213 90% 60%)" },
    { name: "Completed", value: breakdown.completed, color: "hsl(262 74% 58%)" },
    { name: "Cancelled", value: breakdown.cancelled, color: "hsl(351 85% 60%)" },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Dashboard</h2>
        <p className="text-muted-foreground mt-0.5 text-sm">Live overview of Save Ride Gulu operations.</p>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Total Customers" value={summary.totalUsers} icon={Users} isLoading={summary.loading} gradient="gradient-purple-pink" />
        <MetricCard
          title="Riders Online"
          value={summary.onlineBodas}
          icon={Radio}
          isLoading={summary.loading}
          subtitle={`${offlineBodas} offline · ${summary.totalBodas} total`}
          gradient="gradient-blue-purple"
        />
        <MetricCard
          title="Active Requests"
          value={summary.activeRequests}
          icon={Route}
          isLoading={summary.loading}
          subtitle={`${summary.totalRidesToday} total today`}
          gradient="gradient-yellow-pink"
        />
        <MetricCard
          title="Today's Revenue"
          value={summary.todayRevenue}
          isCurrency
          icon={WalletIcon}
          isLoading={summary.loading}
          gradient="gradient-purple-pink"
          highlight
        />
      </div>

      {/* Platform wallet strip */}
      <Card className="border-card-border card-float overflow-hidden">
        <CardContent className="p-5 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl gradient-purple-pink flex items-center justify-center shrink-0">
              <WalletIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Platform Wallet Balance</p>
              {lWallet ? <Skeleton className="h-7 w-32 mt-1" /> : (
                <p className="text-2xl font-extrabold text-foreground">{formatUGX(balance)}</p>
              )}
            </div>
          </div>
          <a href="./wallet" className="text-sm font-semibold text-primary hover:underline">Manage wallet →</a>
        </CardContent>
      </Card>

      {/* Charts row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-1 lg:col-span-4 border-card-border card-float">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground text-base">
              <TrendingUp className="w-4.5 h-4.5 text-primary" />
              Revenue (Last 30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[280px]">
            {lRev ? (
              <Skeleton className="w-full h-full" />
            ) : revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueData}>
                  <defs>
                    <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(262 74% 58%)" />
                      <stop offset="100%" stopColor="hsl(322 78% 62%)" />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    fontSize={11} tickLine={false} axisLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                    fontSize={11} tickLine={false} axisLine={false}
                  />
                  <Tooltip
                    formatter={(v: number) => [formatUGX(v), "Revenue"]}
                    labelFormatter={(l) => new Date(l).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                    contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--card-border))", fontSize: 12 }}
                  />
                  <Bar dataKey="total" fill="url(#barFill)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No transaction data yet</div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1 lg:col-span-3 border-card-border card-float">
          <CardHeader>
            <CardTitle className="text-foreground text-base">Request Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="h-[280px]">
            {breakdown.loading ? (
              <Skeleton className="w-full h-full" />
            ) : breakdownData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={breakdownData} cx="50%" cy="45%" innerRadius={62} outerRadius={92} paddingAngle={3} dataKey="value">
                    {breakdownData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-xs text-muted-foreground">{v}</span>} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--card-border))", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No request data yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent activity */}
      <Card className="border-card-border card-float">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground text-base">
            <Clock className="w-4.5 h-4.5 text-primary" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {lAct ? (
            <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : activities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">No recent activity</div>
          ) : (
            <ul className="divide-y divide-border">
              {activities.map((act) => (
                <li key={`${act.userId}-${act.id}`} className="flex items-start gap-3 py-3">
                  <span className="text-lg leading-none mt-0.5">{ACTIVITY_ICON[act.type] ?? "📋"}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground leading-snug truncate">{act.description}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 capitalize">{act.type.replace(/_/g, " ")}</p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">{formatRelativeTime(act.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

interface MetricCardProps {
  title: string;
  value?: number;
  icon: LucideIcon;
  isLoading: boolean;
  subtitle?: string;
  isCurrency?: boolean;
  highlight?: boolean;
  gradient: string;
}

function MetricCard({ title, value, icon: Icon, isLoading, subtitle, isCurrency, highlight, gradient }: MetricCardProps) {
  return (
    <Card className={`border-card-border card-float overflow-hidden relative ${highlight ? `${gradient} border-transparent` : ""}`}>
      <CardContent className="pt-5 pb-5">
        <div className="flex items-center justify-between mb-3">
          <p className={`text-xs font-semibold ${highlight ? "text-white/80" : "text-muted-foreground"}`}>{title}</p>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${highlight ? "bg-white/20" : gradient}`}>
            <Icon className={`w-4 h-4 ${highlight ? "text-white" : "text-white"}`} />
          </div>
        </div>
        {isLoading ? (
          <Skeleton className={`h-7 w-20 ${highlight ? "bg-white/20" : ""}`} />
        ) : (
          <div className={`text-2xl font-extrabold ${highlight ? "text-white" : "text-foreground"}`}>
            {isCurrency ? formatUGX(value ?? 0) : (value ?? 0).toLocaleString()}
          </div>
        )}
        {subtitle && (
          <p className={`text-[11px] mt-1 ${highlight ? "text-white/70" : "text-muted-foreground"}`}>{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}
