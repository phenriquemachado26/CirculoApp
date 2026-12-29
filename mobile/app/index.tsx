import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { entrarComGoogle, googleClientIds } from "../lib/auth";
import { temSessao } from "../lib/api";

const clients = googleClientIds();
GoogleSignin.configure({ webClientId: clients.webClientId, offlineAccess: false });

export default function LoginScreen() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { temSessao().then((active) => { if (active) router.replace("/mapa"); }); }, [router]);
  async function login() {
    setBusy(true);
    setError("");
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      if (response.type === "cancelled") return;
      const idToken = response.data.idToken;
      if (!idToken) throw new Error("O Google não retornou o token de identidade.");
      await entrarComGoogle(idToken);
      router.replace("/mapa");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no login com Google.");
    } finally {
      setBusy(false);
    }
  }
  return <SafeAreaView style={styles.safe}><View style={styles.page}><View style={styles.card}>
    <Image source={require("../assets/app-icon.png")} style={styles.logo} />
    <Text style={styles.brand}>CírculoApp</Text>
    <Text style={styles.title}>Pessoas queridas, sempre por perto.</Text>
    <Text style={styles.copy}>Compartilhe sua localização somente com pessoas de confiança e quando desejar.</Text>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Pressable accessibilityRole="button" disabled={!clients.webClientId || busy} onPress={login} style={styles.button}>
      {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Continuar com Google</Text>}
    </Pressable>
    {!clients.webClientId || !clients.androidClientId ? <Text style={styles.hint}>Configure os Client IDs OAuth do Google em mobile/app.json para habilitar o login neste APK.</Text> : null}
    <Text style={styles.privacy}>O compartilhamento é voluntário e pode ser interrompido a qualquer momento.</Text>
  </View></View></SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: { flex: 1, justifyContent: "center", padding: 24 },
  card: { backgroundColor: "#fff", borderRadius: 24, padding: 26, gap: 16, elevation: 2 },
  brand: { color: "#087e69", fontSize: 18, fontWeight: "800" },
  logo: { width: 64, height: 64, borderRadius: 18 },
  title: { color: "#17221f", fontSize: 30, lineHeight: 36, fontWeight: "800" },
  copy: { color: "#52615c", fontSize: 16, lineHeight: 24 },
  button: { backgroundColor: "#087e69", borderRadius: 14, minHeight: 54, justifyContent: "center", alignItems: "center", marginTop: 8 },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 }, error: { color: "#b42318" },
  hint: { color: "#8a4b08", fontSize: 13, lineHeight: 19 },
  privacy: { color: "#68756f", fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 4 },
});
