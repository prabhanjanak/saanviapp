import {
  useGetDashboardSummary, getGetDashboardSummaryQueryKey,
  useGetTodayBookings, getGetTodayBookingsQueryKey,
  useGetRecentActivity, getGetRecentActivityQueryKey,
  useGetOccupancyStats, getGetOccupancyStatsQueryKey,
  useGetRevenueStats, getGetRevenueStatsQueryKey,
} from "@workspace/api-client-react";
import {
  BedDouble, Calendar, TrendingUp, Users, ShoppingBag,
  ArrowUpRight, ArrowDownRight, Dumbbell, Receipt,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import { cn } from "@/lib/utils";

function StatCard({
  label, value, icon: Icon, sub, trend, color = "text-primary",
}: {
  label: string; value: string | number; icon: React.ElementType;
  sub?: string; trend?: number; color?: string;
}) {
  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <div className="flex items-start justify-between mb-4">
        <div className={cn("p-2.5 rounded-lg bg-primary/10", color)}>
          <Icon size={20} />
        </div>
        {trend !== undefined && (
          <span className={cn(
            "flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full",
            trend >= 0 ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          )}>
            {trend >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-sm text-muted-foreground mt-0.5">{label}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

const PIE_COLORS = ["#1a5c3a", "#2d7a4f", "#d97706", "#6b7280"];

export default function DashboardPage() {
  const { data: summary } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey() }
  });
  const { data: today } = useGetTodayBookings({
    query: { queryKey: getGetTodayBookingsQueryKey() }
  });
  const { data: activity } = useGetRecentActivity({
    query: { queryKey: getGetRecentActivityQueryKey() }
  });
  const { data: occupancy } = useGetOccupancyStats({
    query: { queryKey: getGetOccupancyStatsQueryKey() }
  });
  const { data: revenue } = useGetRevenueStats({
    query: { queryKey: getGetRevenueStatsQueryKey() }
  });

  const roomStatusData = [
    { name: "Available", value: summary?.availableRooms ?? 0 },
    { name: "Occupied", value: summary?.occupiedRooms ?? 0 },
    { name: "Cleaning", value: summary?.cleaningRooms ?? 0 },
    { name: "Maintenance", value: summary?.maintenanceRooms ?? 0 },
  ].filter(d => d.value > 0);

  return (
    <div className="p-6 max-w-screen-xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">Saanvi Resorts — Today's Overview</p>
      </div>

      {/* Today banner */}
      <div className="bg-primary rounded-xl p-5 mb-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Check-ins Today", value: today?.checkIns?.length ?? 0, icon: "▼" },
          { label: "Check-outs Today", value: today?.checkOuts?.length ?? 0, icon: "▲" },
          { label: "Pending Orders", value: summary?.pendingOrders ?? 0, icon: "🍽" },
          { label: "Occupancy Rate", value: `${summary?.occupancyRate ?? 0}%`, icon: "%" },
        ].map(s => (
          <div key={s.label} className="text-center">
            <p className="text-3xl font-bold text-white">{s.value}</p>
            <p className="text-white/70 text-sm mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Rooms" value={summary?.totalRooms ?? 0} icon={BedDouble} sub="Resort capacity" />
        <StatCard label="Active Bookings" value={summary?.activeBookings ?? 0} icon={Calendar} />
        <StatCard label="Monthly Revenue" value={`₹${((summary?.monthlyRevenue ?? 0) / 1000).toFixed(1)}K`} icon={TrendingUp} />
        <StatCard label="Total Guests" value={summary?.totalGuests ?? 0} icon={Users} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Revenue chart */}
        {revenue && revenue.length > 0 && (
          <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5">
            <h3 className="font-semibold text-foreground mb-4">Monthly Revenue</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                <Tooltip formatter={(v: number) => [`₹${v.toLocaleString()}`, "Revenue"]} />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Room status pie */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Room Status</h3>
          {roomStatusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={roomStatusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value">
                  {roomStatusData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Legend formatter={(v) => <span className="text-xs text-foreground">{v}</span>} />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
              No room data
            </div>
          )}
        </div>
      </div>

      {/* Recent activity + Today's bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent activity */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Recent Activity</h3>
          {(activity ?? []).slice(0, 8).length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-8">No recent activity</p>
          ) : (
            <div className="space-y-3">
              {(activity ?? []).slice(0, 8).map(item => (
                <div key={item.id} className="flex items-start gap-3">
                  <div className={cn("w-2 h-2 rounded-full mt-2 shrink-0", {
                    "bg-green-500": item.type === "checkin",
                    "bg-amber-500": item.type === "checkout",
                    "bg-blue-500": item.type === "payment",
                    "bg-primary": !["checkin","checkout","payment"].includes(item.type ?? ""),
                  })} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{item.description}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Today's bookings */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Today's Schedule</h3>
          {(today?.checkIns?.length ?? 0) === 0 && (today?.checkOuts?.length ?? 0) === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-8">No check-ins or check-outs today</p>
          ) : (
            <div className="space-y-2">
              {(today?.checkIns ?? []).map((b: any) => (
                <div key={`in-${b.id}`} className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-100">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{b.guest?.name ?? `Guest #${b.guestId}`}</p>
                    <p className="text-xs text-muted-foreground">Room {b.room?.roomNumber} • Check-in</p>
                  </div>
                </div>
              ))}
              {(today?.checkOuts ?? []).map((b: any) => (
                <div key={`out-${b.id}`} className="flex items-center gap-3 p-3 bg-amber-50 rounded-lg border border-amber-100">
                  <div className="w-2 h-2 rounded-full bg-amber-500" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{b.guest?.name ?? `Guest #${b.guestId}`}</p>
                    <p className="text-xs text-muted-foreground">Room {b.room?.roomNumber} • Check-out</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
