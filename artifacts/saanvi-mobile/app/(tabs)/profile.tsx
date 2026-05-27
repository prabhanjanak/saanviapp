import React from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: logout },
    ]);
  };

  const styles = makeStyles(colors, insets);

  const getRoleColor = () => {
    if (user?.role === "admin") return "#dc2626";
    if (user?.role === "management") return "#d97706";
    return colors.primary;
  };

  const permissions = user?.role === "admin"
    ? ["Full system access", "User management", "Room management", "Analytics", "Billing"]
    : user?.role === "management"
    ? ["Booking management", "Room management", "Food orders", "Billing", "Reports"]
    : ["View bookings", "Add food orders", "Update room remarks"];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Avatar */}
      <View style={styles.avatarSection}>
        <View style={[styles.avatar, { backgroundColor: getRoleColor() }]}>
          <Text style={styles.avatarText}>
            {user?.name?.split(" ").map(n => n[0]).slice(0, 2).join("") ?? "S"}
          </Text>
        </View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={[styles.roleBadge, { backgroundColor: getRoleColor() + "20" }]}>
          <Text style={[styles.roleText, { color: getRoleColor() }]}>
            {user?.role?.charAt(0).toUpperCase()}{user?.role?.slice(1)}
          </Text>
        </View>
      </View>

      {/* Resort Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Resort</Text>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Feather name="map-pin" size={16} color={colors.primary} />
            <View>
              <Text style={styles.infoLabel}>Location</Text>
              <Text style={styles.infoValue}>Thuppur, Shivamogga, Karnataka</Text>
            </View>
          </View>
          <View style={[styles.infoRow, { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }]}>
            <Feather name="phone" size={16} color={colors.primary} />
            <View>
              <Text style={styles.infoLabel}>Contact</Text>
              <Text style={styles.infoValue}>{user?.phone || "Not set"}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Permissions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Access Level</Text>
        <View style={styles.infoCard}>
          {permissions.map((p, i) => (
            <View key={i} style={[styles.permRow, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, marginTop: 10 }]}>
              <Feather name="check-circle" size={16} color="#16a34a" />
              <Text style={styles.permText}>{p}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* App info */}
      <View style={styles.section}>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Feather name="info" size={16} color={colors.mutedForeground} />
            <View>
              <Text style={styles.infoLabel}>App Version</Text>
              <Text style={styles.infoValue}>Saanvi Resorts v1.0</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} testID="button-logout">
        <Feather name="log-out" size={18} color="#dc2626" />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>, insets: any) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingBottom: insets.bottom + 90 },
    avatarSection: { alignItems: "center", paddingTop: 32, paddingBottom: 24 },
    avatar: {
      width: 80, height: 80, borderRadius: 40,
      alignItems: "center", justifyContent: "center", marginBottom: 14,
    },
    avatarText: { color: "#ffffff", fontSize: 28, fontWeight: "700" as const, fontFamily: "Inter_700Bold" },
    name: { fontSize: 22, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    email: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4 },
    roleBadge: { marginTop: 10, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20 },
    roleText: { fontSize: 13, fontWeight: "600" as const, fontFamily: "Inter_600SemiBold" },
    section: { paddingHorizontal: 16, marginBottom: 16 },
    sectionTitle: { fontSize: 14, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 },
    infoCard: { backgroundColor: colors.card, borderRadius: 14, padding: 16, shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
    infoRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
    infoLabel: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    infoValue: { fontSize: 14, color: colors.foreground, fontFamily: "Inter_500Medium", marginTop: 2 },
    permRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    permText: { fontSize: 14, color: colors.foreground, fontFamily: "Inter_400Regular" },
    logoutBtn: {
      flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
      marginHorizontal: 16, marginBottom: 20, padding: 16,
      borderRadius: 14, backgroundColor: "#dc262615", borderWidth: 1.5, borderColor: "#dc262630",
    },
    logoutText: { fontSize: 16, color: "#dc2626", fontWeight: "600" as const, fontFamily: "Inter_600SemiBold" },
  });
}
