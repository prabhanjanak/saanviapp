import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, TextInput, ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import {
  useListRooms, getListRoomsQueryKey, useUpdateRoomStatus,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const STATUS_COLORS: Record<string, string> = {
  available: "#16a34a",
  occupied: "#dc2626",
  cleaning: "#d97706",
  maintenance: "#6b7280",
};

const ROOM_TYPE_LABELS: Record<string, string> = {
  deluxe: "Deluxe",
  cottage: "Cottage",
  family_suite: "Family Suite",
  dormitory: "Dormitory",
  custom: "Custom",
};

const STATUS_OPTIONS = ["all", "available", "occupied", "cleaning", "maintenance"];

export default function RoomsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const { data: rooms, isLoading, refetch } = useListRooms({
    query: { queryKey: getListRoomsQueryKey() }
  });

  const updateStatus = useUpdateRoomStatus();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const filtered = (rooms ?? []).filter((r) => {
    const matchStatus = filter === "all" || r.status === filter;
    const matchSearch = !search || r.roomNumber.includes(search) ||
      ROOM_TYPE_LABELS[r.type]?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const handleStatusChange = async (roomId: number, newStatus: string) => {
    try {
      await updateStatus.mutateAsync({
        id: roomId,
        data: { status: newStatus as any },
      });
      qc.invalidateQueries({ queryKey: getListRoomsQueryKey() });
    } catch {
      // ignore
    }
  };

  const styles = makeStyles(colors, insets);

  return (
    <View style={styles.container}>
      {/* Search */}
      <View style={styles.searchBar}>
        <Feather name="search" size={16} color={colors.mutedForeground} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search rooms..."
          placeholderTextColor={colors.mutedForeground}
          testID="input-search-rooms"
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Feather name="x" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Status filter */}
      <View style={styles.filterRow}>
        {STATUS_OPTIONS.map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.filterChip, filter === s && styles.filterChipActive]}
            onPress={() => setFilter(s)}
          >
            {s !== "all" && (
              <View style={[styles.dot, { backgroundColor: STATUS_COLORS[s] }]} />
            )}
            <Text style={[styles.filterText, filter === s && styles.filterTextActive]}>
              {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        {["available", "occupied", "cleaning", "maintenance"].map((s) => {
          const count = (rooms ?? []).filter(r => r.status === s).length;
          return (
            <View key={s} style={styles.statChip}>
              <View style={[styles.statDot, { backgroundColor: STATUS_COLORS[s] }]} />
              <Text style={styles.statNum}>{count}</Text>
            </View>
          );
        })}
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id.toString()}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          scrollEnabled={!!filtered.length}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="home" size={40} color={colors.mutedForeground} />
              <Text style={styles.emptyText}>No rooms found</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View
              style={[styles.card, { borderTopColor: STATUS_COLORS[item.status] }]}
              testID={`card-room-${item.id}`}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[item.status] }]} />
                <Text style={styles.roomNum}>Room {item.roomNumber}</Text>
              </View>
              <Text style={styles.roomType}>{ROOM_TYPE_LABELS[item.type] || item.type}</Text>
              <Text style={styles.roomPrice}>₹{Number(item.pricePerNight).toLocaleString()}/night</Text>
              <View style={styles.capacityRow}>
                <Feather name="users" size={12} color={colors.mutedForeground} />
                <Text style={styles.capacityText}>{item.capacity} guests</Text>
              </View>

              <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] + "20" }]}>
                <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>
                  {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                </Text>
              </View>

              {/* Quick status change */}
              {item.status !== "available" && item.status !== "occupied" && (
                <TouchableOpacity
                  style={styles.markAvailable}
                  onPress={() => handleStatusChange(item.id, "available")}
                >
                  <Text style={styles.markAvailableText}>Mark Available</Text>
                </TouchableOpacity>
              )}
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
    searchBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      margin: 16,
      marginBottom: 8,
      backgroundColor: colors.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    searchInput: { flex: 1, fontSize: 15, color: colors.foreground, fontFamily: "Inter_400Regular" },
    filterRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, marginBottom: 8, flexWrap: "wrap" },
    filterChip: {
      flexDirection: "row", alignItems: "center", gap: 5,
      paddingHorizontal: 12, paddingVertical: 6,
      borderRadius: 20, backgroundColor: colors.muted, borderWidth: 1.5, borderColor: "transparent",
    },
    filterChipActive: { backgroundColor: colors.primary + "15", borderColor: colors.primary },
    dot: { width: 8, height: 8, borderRadius: 4 },
    filterText: { fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_500Medium" },
    filterTextActive: { color: colors.primary },
    statsRow: {
      flexDirection: "row", gap: 12, paddingHorizontal: 16, marginBottom: 12,
    },
    statChip: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
    statDot: { width: 8, height: 8, borderRadius: 4 },
    statNum: { fontSize: 13, color: colors.foreground, fontFamily: "Inter_600SemiBold" },
    columnWrapper: { paddingHorizontal: 16, gap: 12 },
    listContent: { paddingBottom: insets.bottom + 90, gap: 12 },
    card: {
      flex: 1, backgroundColor: colors.card, borderRadius: 14,
      borderTopWidth: 4, padding: 14,
      shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2,
    },
    cardHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    roomNum: { fontSize: 15, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    roomType: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 6 },
    roomPrice: { fontSize: 14, fontWeight: "600" as const, color: colors.primary, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
    capacityRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 10 },
    capacityText: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, alignSelf: "flex-start" },
    statusText: { fontSize: 11, fontWeight: "600" as const, fontFamily: "Inter_600SemiBold" },
    markAvailable: { marginTop: 8, paddingVertical: 6, alignItems: "center", borderRadius: 8, backgroundColor: colors.secondary },
    markAvailableText: { fontSize: 12, color: colors.primary, fontFamily: "Inter_600SemiBold" },
    empty: { alignItems: "center", paddingVertical: 60, gap: 12 },
    emptyText: { color: colors.mutedForeground, fontSize: 15, fontFamily: "Inter_400Regular" },
  });
}
