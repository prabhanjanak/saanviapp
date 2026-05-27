import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, ActivityIndicator, Modal, ScrollView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import {
  useListOrders, getListOrdersQueryKey, useUpdateOrder,
  useGetKitchenOrders, getGetKitchenOrdersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const STATUS_COLORS: Record<string, string> = {
  pending: "#d97706",
  preparing: "#3b82f6",
  served: "#16a34a",
  cancelled: "#6b7280",
};

export default function OrdersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [view, setView] = useState<"list" | "kitchen">("list");
  const [filter, setFilter] = useState("all");

  const { data: orders, isLoading, refetch } = useListOrders({
    query: { queryKey: getListOrdersQueryKey() }
  });
  const { data: kitchen, refetch: refetchKitchen } = useGetKitchenOrders({
    query: { queryKey: getGetKitchenOrdersQueryKey() }
  });
  const updateOrder = useUpdateOrder();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refetchKitchen()]);
    setRefreshing(false);
  };

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    try {
      await updateOrder.mutateAsync({ id: orderId, data: { status: newStatus as any } });
      qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
      qc.invalidateQueries({ queryKey: getGetKitchenOrdersQueryKey() });
    } catch { }
  };

  const filtered = (orders ?? []).filter(o =>
    filter === "all" || o.status === filter
  );

  const styles = makeStyles(colors, insets);

  return (
    <View style={styles.container}>
      {/* View Toggle */}
      <View style={styles.toggle}>
        <TouchableOpacity
          style={[styles.toggleBtn, view === "list" && styles.toggleActive]}
          onPress={() => setView("list")}
        >
          <Text style={[styles.toggleText, view === "list" && styles.toggleTextActive]}>Orders</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, view === "kitchen" && styles.toggleActive]}
          onPress={() => setView("kitchen")}
        >
          <Text style={[styles.toggleText, view === "kitchen" && styles.toggleTextActive]}>Kitchen</Text>
        </TouchableOpacity>
      </View>

      {view === "list" ? (
        <>
          {/* Filter */}
          <View style={styles.filterRow}>
            {["all", "pending", "preparing", "served"].map(s => (
              <TouchableOpacity
                key={s}
                style={[styles.filterChip, filter === s && styles.filterActive]}
                onPress={() => setFilter(s)}
              >
                {s !== "all" && <View style={[styles.dot, { backgroundColor: STATUS_COLORS[s] }]} />}
                <Text style={[styles.filterText, filter === s && styles.filterTextActive]}>
                  {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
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
                  <Feather name="shopping-bag" size={36} color={colors.mutedForeground} />
                  <Text style={styles.emptyText}>No orders</Text>
                </View>
              }
              renderItem={({ item }) => (
                <View style={styles.orderCard} testID={`card-order-${item.id}`}>
                  <View style={styles.orderHeader}>
                    <Text style={styles.orderId}>Order #{item.id}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] + "20" }]}>
                      <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>
                        {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.bookingRef}>
                    Booking #{item.bookingId} • Room {(item as any).booking?.room?.roomNumber ?? "—"}
                  </Text>

                  {(item.items ?? []).map((oi) => (
                    <View key={oi.id} style={styles.itemRow}>
                      <Text style={styles.itemName}>{oi.menuItem?.name ?? `Item #${oi.menuItemId}`}</Text>
                      <Text style={styles.itemQty}>x{oi.quantity}</Text>
                      <Text style={styles.itemPrice}>₹{(oi.unitPrice * oi.quantity).toFixed(0)}</Text>
                    </View>
                  ))}

                  {item.remarks ? (
                    <View style={styles.remarkBox}>
                      <Feather name="message-square" size={12} color={colors.mutedForeground} />
                      <Text style={styles.remarkText}>{item.remarks}</Text>
                    </View>
                  ) : null}

                  <View style={styles.orderFooter}>
                    <Text style={styles.totalAmount}>Total: ₹{Number(item.totalAmount).toFixed(0)}</Text>
                    {item.status === "pending" && (
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: "#3b82f6" }]}
                        onPress={() => handleStatusChange(item.id, "preparing")}
                      >
                        <Text style={styles.actionBtnText}>Preparing</Text>
                      </TouchableOpacity>
                    )}
                    {item.status === "preparing" && (
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: "#16a34a" }]}
                        onPress={() => handleStatusChange(item.id, "served")}
                      >
                        <Text style={styles.actionBtnText}>Served</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}
            />
          )}
        </>
      ) : (
        /* Kitchen dashboard */
        <ScrollView
          contentContainerStyle={styles.kitchenContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        >
          {["pending", "preparing"].map(status => {
            const items: any[] = status === "pending" ? (kitchen?.pending ?? []) : (kitchen?.preparing ?? []);
            return (
              <View key={status} style={styles.kitchenSection}>
                <View style={[styles.kitchenHeader, { backgroundColor: STATUS_COLORS[status] }]}>
                  <Text style={styles.kitchenTitle}>
                    {status.charAt(0).toUpperCase() + status.slice(1)} ({items.length})
                  </Text>
                </View>
                {items.length === 0 ? (
                  <View style={styles.kitchenEmpty}>
                    <Text style={styles.kitchenEmptyText}>No orders</Text>
                  </View>
                ) : items.map((o: any) => (
                  <View key={o.id} style={styles.kitchenCard}>
                    <View style={styles.kitchenCardHeader}>
                      <Text style={styles.kitchenOrderId}>#{o.id}</Text>
                      <Text style={styles.kitchenRoom}>Room {o.booking?.room?.roomNumber ?? "?"}</Text>
                    </View>
                    {(o.items ?? []).map((oi: any) => (
                      <Text key={oi.id} style={styles.kitchenItem}>
                        {oi.menuItem?.name ?? `Item #${oi.menuItemId}`} × {oi.quantity}
                      </Text>
                    ))}
                    {o.remarks ? <Text style={styles.kitchenRemark}>{o.remarks}</Text> : null}
                    <TouchableOpacity
                      style={[styles.kitchenBtn, {
                        backgroundColor: status === "pending" ? "#3b82f6" : "#16a34a"
                      }]}
                      onPress={() => handleStatusChange(o.id, status === "pending" ? "preparing" : "served")}
                    >
                      <Text style={styles.kitchenBtnText}>
                        {status === "pending" ? "Start Preparing" : "Mark Served"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>, insets: any) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    toggle: {
      flexDirection: "row",
      margin: 16,
      backgroundColor: colors.muted,
      borderRadius: 12,
      padding: 4,
    },
    toggleBtn: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: 10 },
    toggleActive: { backgroundColor: colors.primary },
    toggleText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.mutedForeground },
    toggleTextActive: { color: "#ffffff" },
    filterRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, marginBottom: 12, flexWrap: "wrap" },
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
    orderCard: {
      backgroundColor: colors.card, borderRadius: 14, padding: 16,
      shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2,
    },
    orderHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
    orderId: { fontSize: 16, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
    statusText: { fontSize: 12, fontWeight: "600" as const, fontFamily: "Inter_600SemiBold" },
    bookingRef: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 10 },
    itemRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 4, borderTopWidth: 1, borderTopColor: colors.border },
    itemName: { flex: 1, fontSize: 14, color: colors.foreground, fontFamily: "Inter_400Regular" },
    itemQty: { fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_500Medium", marginHorizontal: 8 },
    itemPrice: { fontSize: 13, color: colors.primary, fontFamily: "Inter_600SemiBold" },
    remarkBox: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8, backgroundColor: colors.muted, borderRadius: 8, padding: 8 },
    remarkText: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", flex: 1 },
    orderFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 },
    totalAmount: { fontSize: 15, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    actionBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
    actionBtnText: { color: "#ffffff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
    empty: { alignItems: "center", paddingVertical: 60, gap: 10 },
    emptyText: { color: colors.mutedForeground, fontSize: 15, fontFamily: "Inter_400Regular" },
    kitchenContent: { padding: 16, paddingBottom: insets.bottom + 90, gap: 20 },
    kitchenSection: { borderRadius: 14, overflow: "hidden", backgroundColor: colors.card },
    kitchenHeader: { padding: 12 },
    kitchenTitle: { color: "#ffffff", fontSize: 15, fontWeight: "700" as const, fontFamily: "Inter_700Bold" },
    kitchenEmpty: { padding: 20, alignItems: "center" },
    kitchenEmptyText: { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    kitchenCard: { padding: 14, borderTopWidth: 1, borderTopColor: colors.border },
    kitchenCardHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
    kitchenOrderId: { fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    kitchenRoom: { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    kitchenItem: { fontSize: 14, color: colors.foreground, fontFamily: "Inter_400Regular", paddingVertical: 2 },
    kitchenRemark: { fontSize: 12, color: "#d97706", fontFamily: "Inter_500Medium", marginTop: 4, fontStyle: "italic" },
    kitchenBtn: { marginTop: 10, padding: 10, borderRadius: 10, alignItems: "center" },
    kitchenBtnText: { color: "#ffffff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  });
}
