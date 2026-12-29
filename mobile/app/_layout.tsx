import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useEffect } from "react";
import { restoreSharingIfEnabled } from "../lib/location";
export default function RootLayout() {
  useEffect(() => { void restoreSharingIfEnabled().catch((error) => console.warn("Não foi possível restaurar o compartilhamento em segundo plano.", error)); }, []);
  return <SafeAreaProvider><StatusBar style="dark" backgroundColor="#f4f7f6" /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#f4f7f6" } }} /></SafeAreaProvider>;
}
