import { useRef, useCallback } from "react";
import {
  BackHandler,
  Platform,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { WebView } from "react-native-webview";
import { useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

const RESORT_URL =
  process.env["EXPO_PUBLIC_WEB_URL"] ??
  `https://${process.env["EXPO_PUBLIC_DOMAIN"] ?? ""}`;

function LoadingView() {
  return (
    <View style={styles.loadingContainer}>
      <View style={styles.loadingBox}>
        <ActivityIndicator size="large" color="#1a5c3a" />
        <Text style={styles.loadingTitle}>Saanvi Resorts</Text>
        <Text style={styles.loadingSubtitle}>Loading staff portal…</Text>
      </View>
    </View>
  );
}

function OfflineView({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.offlineContainer}>
      <Text style={styles.offlineIcon}>🌿</Text>
      <Text style={styles.offlineTitle}>No Connection</Text>
      <Text style={styles.offlineSubtitle}>
        Please check your internet connection and try again.
      </Text>
      <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
        <Text style={styles.retryText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const canGoBackRef = useRef(false);

  // Android hardware back button — navigate back inside WebView
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return;
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (canGoBackRef.current && webViewRef.current) {
          webViewRef.current.goBack();
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [])
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <WebView
        ref={webViewRef}
        source={{ uri: RESORT_URL }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        allowsBackForwardNavigationGestures
        renderLoading={() => <LoadingView />}
        renderError={() => <OfflineView onRetry={() => webViewRef.current?.reload()} />}
        onNavigationStateChange={(state) => {
          canGoBackRef.current = state.canGoBack;
        }}
        onShouldStartLoadWithRequest={() => true}
      />
    </SafeAreaView>
  );
}

const GREEN = "#1a5c3a";

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: GREEN,
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#f4faf6",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingBox: {
    alignItems: "center",
    gap: 12,
  },
  loadingTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: GREEN,
    marginTop: 8,
  },
  loadingSubtitle: {
    fontSize: 14,
    color: "#666",
  },
  offlineContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#f4faf6",
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  offlineIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  offlineTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: GREEN,
    marginBottom: 8,
  },
  offlineSubtitle: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: GREEN,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 10,
  },
  retryText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
