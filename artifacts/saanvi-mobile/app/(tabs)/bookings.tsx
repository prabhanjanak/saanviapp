import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import {
  useListBookings, getListBookingsQueryKey,
  useCheckInBooking, useCheckOutBooking,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const STATUS_COLORS: Record<string, string> = {
  pending: "#d97706",
  confirmed: "#3b82f6",
  checked_in: "#16a34a",
  checked_out: "#6b7280",
  cancelled: "#dc2626",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  checked_in: "Checked In",
  checked_out: "Checked Out",
  cancelled: "Cancelled",
};

export default function BookingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  const { data: bookings, isLoading, refetch } = useListBookings({
    query: { queryKey: getListBookingsQueryKey() }
  });
  const checkIn = useCheckInBooking();
  const checkOut = useCheckOutBooking();

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const filtered = (bookings ?? []).filter(b =>
    filter === "all" || b.status === filter
  );

  const handleCheckIn = async (id: number) => {
    try {
      await checkIn.mutateAsync({ id });
      qc.invalidateQueries({ queryKey: getListBookingsQueryKey() });
    } catch { }
  };

  const handleCheckOut = async (id: number) => {
    try {
      await checkOut.mutateAsync({ id });
      qc.invalidateQueries({ queryKey: getListBookingsQueryKey() });
    } catch { }
  };

  const styles = makeStyles(colors, insets);

  return (
    <View style={styles.container}>
      {/* Filter tabs */}
      <View style={styles.filterRow}>
        {["all", "confirmed", "checked_in", "checked_out"].map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.filterChip, filter === s && styles.filterActive]}
            onPress={() => setFilter(s)}
          >
            {s !== "all" && <View style={[styles.dot, { backgroundColor: STATUS_COLORS[s] }]} />}
            <Text style={[styles.filterText, filter === s && styles.filterTextActive]}>
              {s === "all" ? "All" : STATUS_LABELS[s]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={i => i.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          scrollEnabled={!!filtered.length}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="calendar" size={36} color={colors.mutedForeground} />
              <Text style={styles.emptyText}>No bookings found</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card} testID={`card-booking-${item.id}`}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.guestName}>{item.guest?.name ?? `Guest #${item.guestId}`}</Text>
                  <Text style={styles.guestPhone}>{item.guest?.phone}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] + "20" }]}>
                  <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>
                    {STATUS_LABELS[item.status]}
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Feather name="home" size={14} color={colors.mutedForeground} />
                <Text style={styles.detailText}>
                  Room {item.room?.roomNumber ?? item.roomId} • {item.room?.type ?? ""}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Feather name="calendar" size={14} color={colors.mutedForeground} />
                <Text style={styles.detailText}>{item.checkIn} → {item.checkOut}</Text>
              </View>
              <View style={styles.detailRow}>
                <Feather name="users" size={14} color={colors.mutedForeground} />
                <Text style={styles.detailText}>{item.numberOfGuests} guests</Text>
              </View>

              {item.specialRequests ? (
                <View style={styles.remarkBox}>
                  <Feather name="message-square" size={12} color={colors.mutedForeground} />
                  <Text style={styles.remarkText}>{item.specialRequests}</Text>
                </View>
              ) : null}

              <View style={styles.cardFooter}>
                <View style={[styles.payBadge, {
                  backgroundColor: item.paymentStatus === "paid" ? "#16a34a20" : item.paymentStatus === "partial" ? "#d9770620" : "#dc262620"
                }]}>
                  <Text style={[styles.payText, {
                    color: item.paymentStatus === "paid" ? "#16a34a" : item.paymentStatus === "partial" ? "#d97706" : "#dc2626"
                  }]}>{item.paymentStatus}</Text>
                </View>
                {item.status === "confirmed" && (
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: "#16a34a" }]}
                    onPress={() => handleCheckIn(item.id)}
                  >
                    <Text style={styles.actionBtnText}>Check In</Text>
                  </TouchableOpacity>
                )}
                {item.status === "checked_in" && (
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: "#d97706" }]}
                    onPress={() => handleCheckOut(item.id)}
                  >
                    <Text style={styles.actionBtnText}>Check Out</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>, insets: any) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    filterRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingVertical: 12, flexWrap: "wrap" },
    filterChip: {
      flexDirection: "row", alignItems: "center", gap: 5,
      paddingHorizontal: 12, paddingVertical: 6,
      borderRadius: 20, backgroundColor: colors.muted, borderWidth: 1.5, borderColor: "transparent",
    },
    filterActive: { backgroundColor: colors.primary + "15", borderColor: colors.primary },
    dot: { width: 8, height: 8, borderRadius: 4 },
    filterText: { fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_500Medium" },
    filterTextActive: { color: colors.primary },
    listContent: { paddingHorizontal: 16, paddingBottom: insets.bottom + 90, gap: 12 },
    card: {
      backgroundColor: colors.card, borderRadius: 14, padding: 16,
      shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2,
    },
    cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 },
    guestName: { fontSize: 17, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    guestPhone: { fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
    statusText: { fontSize: 12, fontWeight: "600" as const, fontFamily: "Inter_600SemiBold" },
    detailRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
    detailText: { fontSize: 14, color: colors.foreground, fontFamily: "Inter_400Regular" },
    remarkBox: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8, backgroundColor: colors.muted, borderRadius: 8, padding: 8 },
    remarkText: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", flex: 1 },
    cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
    payBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
    payText: { fontSize: 12, fontWeight: "600" as const, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
    actionBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
    actionBtnText: { color: "#ffffff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
    empty: { alignItems: "center", paddingVertical: 60, gap: 10 },
    emptyText: { color: colors.mutedForeground, fontSize: 15, fontFamily: "Inter_400Regular" },
  });
}
