import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
export default function RootLayout() {
  return <SafeAreaProvider><StatusBar style="dark" backgroundColor="#f4f7f6" /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#f4f7f6" } }} /></SafeAreaProvider>;
}
