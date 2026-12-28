import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { entrarComGoogle, googleClientIds } from "../lib/auth";
import { temSessao } from "../lib/api";
WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const clients = googleClientIds();
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: clients.webClientId, androidClientId: clients.androidClientId,
    scopes: ["openid", "profile", "email"],
  });
  useEffect(() => { temSessao().then((active) => { if (active) router.replace("/perfil"); }); }, [router]);
  useEffect(() => {
    if (response?.type !== "success") return;
    const idToken = response.params.id_token;
    if (!idToken) { setError("O Google não retornou o token de identidade."); return; }
    setBusy(true);
    entrarComGoogle(idToken).then(() => router.replace("/perfil"))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Falha no login."))
      .finally(() => setBusy(false));
  }, [response, router]);
  return <View style={styles.page}><View style={styles.card}>
    <Text style={styles.brand}>CírculoApp</Text>
    <Text style={styles.title}>Pessoas queridas, sempre por perto.</Text>
    <Text style={styles.copy}>Compartilhe sua localização somente com pessoas de confiança e quando desejar.</Text>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Pressable accessibilityRole="button" disabled={!request || busy} onPress={() => promptAsync()} style={styles.button}>
      {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Continuar com Google</Text>}
    </Pressable>
    {!clients.webClientId || !clients.androidClientId ? <Text style={styles.hint}>Configure os Client IDs OAuth do Google em mobile/app.json para habilitar o login neste APK.</Text> : null}
    <Text style={styles.privacy}>O compartilhamento é voluntário e pode ser interrompido a qualquer momento.</Text>
  </View></View>;
}
const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: "center", padding: 24 },
  card: { backgroundColor: "#fff", borderRadius: 24, padding: 26, gap: 16, elevation: 2 },
  brand: { color: "#087e69", fontSize: 18, fontWeight: "800" },
  title: { color: "#17221f", fontSize: 30, lineHeight: 36, fontWeight: "800" },
  copy: { color: "#52615c", fontSize: 16, lineHeight: 24 },
  button: { backgroundColor: "#087e69", borderRadius: 14, minHeight: 54, justifyContent: "center", alignItems: "center", marginTop: 8 },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 }, error: { color: "#b42318" },
  hint: { color: "#8a4b08", fontSize: 13, lineHeight: 19 },
  privacy: { color: "#68756f", fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 4 },
});
