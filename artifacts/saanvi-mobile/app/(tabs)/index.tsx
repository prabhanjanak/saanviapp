import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";
import {
  useGetDashboardSummary,
  getGetDashboardSummaryQueryKey,
  useGetTodayBookings,
  getGetTodayBookingsQueryKey,
  useGetRecentActivity,
  getGetRecentActivityQueryKey,
} from "@workspace/api-client-react";

function StatCard({ label, value, icon, color, sub }: {
  label: string; value: string | number; icon: string; color: string; sub?: string;
}) {
  const colors = useColors();
  const styles = makeStyles(colors, { top: 0, bottom: 0, left: 0, right: 0 });
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={[styles.statIcon, { backgroundColor: color + "20" }]}>
        <Feather name={icon as any} size={20} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {sub && <Text style={styles.statSub}>{sub}</Text>}
    </View>
  );
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  const { data: summary, isLoading: loadingSummary, refetch: refetchSummary } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey() }
  });
  const { data: todayData, refetch: refetchToday } = useGetTodayBookings({
    query: { queryKey: getGetTodayBookingsQueryKey() }
  });
  const { data: recentActivity, refetch: refetchActivity } = useGetRecentActivity({
    query: { queryKey: getGetRecentActivityQueryKey() }
  });

  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchSummary(), refetchToday(), refetchActivity()]);
    setRefreshing(false);
  };

  const styles = makeStyles(colors, insets);

  const getRoleColor = () => {
    if (user?.role === "admin") return "#dc2626";
    if (user?.role === "management") return "#d97706";
    return colors.primary;
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good morning,</Text>
          <Text style={styles.userName}>{user?.name || "Staff"}</Text>
        </View>
        <View style={[styles.roleBadge, { backgroundColor: getRoleColor() + "20" }]}>
          <Text style={[styles.roleText, { color: getRoleColor() }]}>{user?.role}</Text>
        </View>
      </View>

      {/* Today summary */}
      <View style={styles.todayBanner}>
        <Text style={styles.todayTitle}>Today at a Glance</Text>
        <View style={styles.todayRow}>
          <View style={styles.todayItem}>
            <Text style={styles.todayNum}>{todayData?.checkIns?.length ?? 0}</Text>
            <Text style={styles.todayLbl}>Check-ins</Text>
          </View>
          <View style={styles.todayDivider} />
          <View style={styles.todayItem}>
            <Text style={styles.todayNum}>{todayData?.checkOuts?.length ?? 0}</Text>
            <Text style={styles.todayLbl}>Check-outs</Text>
          </View>
          <View style={styles.todayDivider} />
          <View style={styles.todayItem}>
            <Text style={styles.todayNum}>{summary?.pendingOrders ?? 0}</Text>
            <Text style={styles.todayLbl}>Orders</Text>
          </View>
        </View>
      </View>

      {/* Stats grid */}
      {loadingSummary ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
      ) : (
        <View style={styles.statsGrid}>
          <StatCard
            label="Occupancy Rate"
            value={`${summary?.occupancyRate ?? 0}%`}
            icon="bar-chart-2"
            color={colors.primary}
          />
          <StatCard
            label="Available Rooms"
            value={summary?.availableRooms ?? 0}
            icon="home"
            color="#16a34a"
            sub={`of ${summary?.totalRooms ?? 0} total`}
          />
          <StatCard
            label="Active Bookings"
            value={summary?.activeBookings ?? 0}
            icon="calendar"
            color="#d97706"
          />
          <StatCard
            label="Monthly Revenue"
            value={`₹${((summary?.monthlyRevenue ?? 0) / 1000).toFixed(1)}K`}
            icon="trending-up"
            color="#3b82f6"
          />
        </View>
      )}

      {/* Recent activity */}
      <Text style={styles.sectionTitle}>Recent Activity</Text>
      {(recentActivity ?? []).slice(0, 8).map((item) => (
        <View key={item.id} style={styles.activityItem}>
          <View style={[styles.activityDot, {
            backgroundColor:
              item.type === "checkin" ? "#16a34a" :
              item.type === "checkout" ? "#d97706" :
              item.type === "payment" ? "#3b82f6" : colors.primary
          }]} />
          <View style={styles.activityText}>
            <Text style={styles.activityDesc}>{item.description}</Text>
            <Text style={styles.activityTime}>
              {new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </Text>
          </View>
        </View>
      ))}

      {(!recentActivity || recentActivity.length === 0) && (
        <View style={styles.emptyState}>
          <Feather name="clock" size={36} color={colors.mutedForeground} />
          <Text style={styles.emptyText}>No recent activity</Text>
        </View>
      )}
    </ScrollView>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number; left: number; right: number }) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingBottom: insets.bottom + 90 },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: 20,
      paddingTop: 16,
    },
    greeting: { fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    userName: { fontSize: 20, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    roleBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
    roleText: { fontSize: 12, fontWeight: "600" as const, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
    todayBanner: {
      marginHorizontal: 16,
      backgroundColor: colors.primary,
      borderRadius: 16,
      padding: 18,
      marginBottom: 20,
    },
    todayTitle: { color: "rgba(255,255,255,0.8)", fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 12 },
    todayRow: { flexDirection: "row", alignItems: "center" },
    todayItem: { flex: 1, alignItems: "center" },
    todayNum: { color: "#ffffff", fontSize: 28, fontWeight: "700" as const, fontFamily: "Inter_700Bold" },
    todayLbl: { color: "rgba(255,255,255,0.75)", fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
    todayDivider: { width: 1, height: 36, backgroundColor: "rgba(255,255,255,0.25)" },
    statsGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
      paddingHorizontal: 16,
      marginBottom: 24,
    },
    statCard: {
      width: "47.5%",
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 16,
      borderLeftWidth: 4,
      shadowColor: "#000",
      shadowOpacity: 0.05,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 10 },
    statValue: { fontSize: 22, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    statLabel: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 },
    statSub: { fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 },
    sectionTitle: {
      fontSize: 16, fontWeight: "700" as const, color: colors.foreground,
      fontFamily: "Inter_700Bold", paddingHorizontal: 16, marginBottom: 12,
    },
    activityItem: {
      flexDirection: "row",
      alignItems: "flex-start",
      paddingHorizontal: 16,
      marginBottom: 14,
      gap: 12,
    },
    activityDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
    activityText: { flex: 1 },
    activityDesc: { fontSize: 14, color: colors.foreground, fontFamily: "Inter_400Regular" },
    activityTime: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 },
    emptyState: { alignItems: "center", paddingVertical: 32, gap: 10 },
    emptyText: { color: colors.mutedForeground, fontSize: 14, fontFamily: "Inter_400Regular" },
  });
}
