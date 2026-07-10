import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Users, Bike, Route, Wallet, TrendingUp, Clock } from "lucide-react";
import { formatUGX, formatRelativeTime, requestStatusVariant } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  useDashboardSummary,
  useDashboardRevenue,
  useDashboardBreakdown,
  useRecentActivities,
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

  const breakdownData = [
    { name: "Pending", value: breakdown.pending, color: "#f59e0b" },
    { name: "Active", value: breakdown.active, color: "#2563eb" },
    { name: "Completed", value: breakdown.completed, color: "#94a3b8" },
    { name: "Cancelled", value: breakdown.cancelled, color: "#dc2626" },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h2>
        <p className="text-muted-foreground mt-1">Live overview of Save Ride Gulu operations.</p>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Total Users" value={summary.totalUsers} icon={Users} isLoading={summary.loading} />
        <MetricCard
          title="Total Bodas"
          value={summary.totalBodas}
          icon={Bike}
          isLoading={summary.loading}
          subtitle={`${summary.onlineBodas} online now`}
        />
        <MetricCard
          title="Active Requests"
          value={summary.activeRequests}
          icon={Route}
          isLoading={summary.loading}
          subtitle={`${summary.totalRidesToday} total today`}
        />
        <MetricCard
          title="Today's Revenue"
          value={summary.todayRevenue}
          isCurrency
          icon={Wallet}
          isLoading={summary.loading}
          highlight
        />
      </div>

      {/* Charts row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-800">
              <TrendingUp className="w-5 h-5 text-primary" />
              Revenue (Last 30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {lRev ? (
              <Skeleton className="w-full h-full" />
            ) : revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueData}>
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    fontSize={12} tickLine={false} axisLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `UGX ${(v / 1000).toFixed(0)}k`}
                    fontSize={12} tickLine={false} axisLine={false}
                  />
                  <Tooltip
                    formatter={(v: number) => [formatUGX(v), "Revenue"]}
                    labelFormatter={(l) => new Date(l).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                    contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }}
                  />
                  <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No transaction data yet</div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-3 border-slate-200">
          <CardHeader>
            <CardTitle className="text-slate-800">Request Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {breakdown.loading ? (
              <Skeleton className="w-full h-full" />
            ) : breakdownData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={breakdownData} cx="50%" cy="45%" innerRadius={70} outerRadius={100} paddingAngle={3} dataKey="value">
                    {breakdownData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-xs text-slate-600">{v}</span>} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No request data yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent activity */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-slate-800">
            <Clock className="w-5 h-5 text-primary" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {lAct ? (
            <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : activities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">No recent activity</div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {activities.map((act) => (
                <li key={`${act.userId}-${act.id}`} className="flex items-start gap-3 py-3">
                  <span className="text-lg leading-none mt-0.5">{ACTIVITY_ICON[act.type] ?? "📋"}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-800 leading-snug truncate">{act.description}</p>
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
}

function MetricCard({ title, value, icon: Icon, isLoading, subtitle, isCurrency, highlight }: MetricCardProps) {
  return (
    <Card className={`border-slate-200 ${highlight ? "bg-primary text-primary-foreground border-primary" : ""}`}>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-3">
          <p className={`text-sm font-medium ${highlight ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{title}</p>
          <Icon className={`w-5 h-5 ${highlight ? "text-primary-foreground/70" : "text-muted-foreground"}`} />
        </div>
        {isLoading ? (
          <Skeleton className={`h-8 w-24 ${highlight ? "bg-primary-foreground/20" : ""}`} />
        ) : (
          <div className={`text-3xl font-bold ${highlight ? "text-primary-foreground" : "text-foreground"}`}>
            {isCurrency ? formatUGX(value ?? 0) : (value ?? 0).toLocaleString()}
          </div>
        )}
        {subtitle && (
          <p className={`text-xs mt-1 ${highlight ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}
