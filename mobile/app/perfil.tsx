import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { requestApi } from "../lib/api";
import { sair } from "../lib/auth";

type Perfil = { nome_exibicao: string | null; apelido: string | null; avatar_slug: string | null };
const AVATARES = [
  ["AV01", "Pai", "account"], ["AV02", "Mãe", "account-heart"], ["AV03", "Esposo", "account-tie"],
  ["AV04", "Esposa", "account-heart-outline"], ["AV05", "Filho", "baby-face"], ["AV06", "Filha", "face-woman-shimmer"],
  ["AV07", "Avô", "glasses"], ["AV08", "Avó", "crown"], ["AV09", "Tio", "account-circle"],
  ["AV10", "Tia", "face-woman"], ["AV11", "Sobrinho", "face-man"], ["AV12", "Sobrinha", "face-woman-outline"],
  ["AV13", "Neto", "account-child"], ["AV14", "Neta", "account-child-outline"], ["AV15", "Outros", "account-group"],
] as const;

export default function PerfilScreen() {
  const router = useRouter();
  const [perfil, setPerfil] = useState<Perfil>({ nome_exibicao: "", apelido: "", avatar_slug: null });
  const [busy, setBusy] = useState(true); const [saving, setSaving] = useState(false); const [message, setMessage] = useState("");
  const carregar = useCallback(async () => {
    try { const result = await requestApi<{ perfil: Perfil | null }>("/api/mobile/perfil"); if (result.perfil) setPerfil(result.perfil); }
    catch (err) { const text = err instanceof Error ? err.message : "Falha ao carregar perfil."; if (text.toLowerCase().includes("autenticado")) { await sair(); router.replace("/"); } else setMessage(text); }
    finally { setBusy(false); }
  }, [router]);
  useEffect(() => { void carregar(); }, [carregar]);
  async function salvar() {
    setSaving(true); setMessage("");
    try { await requestApi("/api/mobile/perfil", { method: "PUT", body: JSON.stringify({ nomeExibicao: perfil.nome_exibicao ?? "", apelido: perfil.apelido ?? "", avatarSlug: perfil.avatar_slug ?? "" }) }); setMessage("Perfil salvo."); }
    catch (err) { setMessage(err instanceof Error ? err.message : "Falha ao salvar perfil."); } finally { setSaving(false); }
  }
  if (busy) return <SafeAreaView style={styles.loading}><ActivityIndicator color="#087e69" /></SafeAreaView>;
  return <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}><ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
    <View style={styles.top}><Pressable onPress={() => router.replace("/mapa")}><Text style={styles.brand}>CírculoApp</Text></Pressable><Pressable onPress={async () => { await sair(); router.replace("/"); }}><Text style={styles.logout}>Sair</Text></Pressable></View>
    <View style={styles.nav}><Pressable onPress={() => router.replace("/mapa")} style={styles.navButton}><MaterialCommunityIcons name="map-marker-radius" size={18} color="#087e69"/><Text style={styles.navText}>Mapa</Text></Pressable><Pressable onPress={() => router.push("/pessoas")} style={styles.navButton}><MaterialCommunityIcons name="account-multiple" size={18} color="#087e69"/><Text style={styles.navText}>Pessoas</Text></Pressable><View style={[styles.navButton, styles.navActive]}><MaterialCommunityIcons name="account-cog" size={18} color="#fff"/><Text style={[styles.navText, styles.navActiveText]}>Perfil</Text></View></View>
    <Text style={styles.eyebrow}>SUA CONTA</Text><Text style={styles.title}>Seu perfil</Text><Text style={styles.copy}>Escolha como você aparece para as pessoas do seu círculo.</Text>
    <View style={styles.card}>
      <Text style={styles.label}>Nome de exibição</Text><TextInput accessibilityLabel="Nome de exibição" style={styles.input} value={perfil.nome_exibicao ?? ""} onChangeText={(value) => setPerfil({ ...perfil, nome_exibicao: value })} maxLength={100} placeholder="Seu nome" placeholderTextColor="#87938d" />
      <Text style={styles.label}>Apelido</Text><TextInput accessibilityLabel="Apelido" style={styles.input} value={perfil.apelido ?? ""} onChangeText={(value) => setPerfil({ ...perfil, apelido: value })} maxLength={50} placeholder="Como seu círculo chama você" placeholderTextColor="#87938d" />
      <Text style={styles.label}>Seu avatar</Text><View style={styles.grid}>{AVATARES.map(([slug, rotulo, icone]) => { const selected = perfil.avatar_slug === slug; return <Pressable key={slug} accessibilityRole="button" accessibilityLabel={rotulo} accessibilityState={{ selected }} onPress={() => setPerfil({ ...perfil, avatar_slug: slug })} style={[styles.avatar, selected && styles.avatarSelected]}><MaterialCommunityIcons name={icone} size={23} color={selected ? "#fff" : "#176b5d"}/><Text style={[styles.avatarText, selected && styles.avatarTextSelected]}>{rotulo}</Text></Pressable>; })}</View>
      {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}<Pressable disabled={saving} onPress={salvar} style={styles.save}>{saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Salvar perfil</Text>}</Pressable>
    </View>
  </ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1 }, loading: { flex: 1, justifyContent: "center", alignItems: "center" }, page: { padding: 20, paddingBottom: 40, gap: 12 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, brand: { color: "#075e54", fontWeight: "900", fontSize: 19, letterSpacing: -0.4 }, logout: { color: "#52615c", fontWeight: "700", padding: 8 },
  nav: { flexDirection: "row", backgroundColor: "#e8efec", borderRadius: 16, padding: 4, gap: 3, marginBottom: 5 }, navButton: { flex: 1, minHeight: 44, borderRadius: 12, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center" }, navActive: { backgroundColor: "#075e54" }, navText: { color: "#176b5d", fontWeight: "700", fontSize: 13 }, navActiveText: { color: "#fff" },
  eyebrow: { color: "#718079", fontSize: 11, fontWeight: "800", letterSpacing: 1.3, marginTop: 3 }, title: { fontSize: 30, lineHeight: 36, fontWeight: "800", color: "#152721", letterSpacing: -0.7 }, copy: { color: "#52615c", fontSize: 15, lineHeight: 22, marginBottom: 4 },
  card: { backgroundColor: "#fff", borderRadius: 22, padding: 18, gap: 11, elevation: 2, shadowColor: "#173e33", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } }, label: { color: "#34443e", fontWeight: "700", marginTop: 4 }, input: { borderColor: "#dce5e1", borderWidth: 1, backgroundColor: "#fbfcfb", borderRadius: 13, minHeight: 50, paddingHorizontal: 13, color: "#17221f", fontSize: 15 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, avatar: { width: "31%", minHeight: 70, borderRadius: 14, backgroundColor: "#f1f6f4", alignItems: "center", justifyContent: "center", gap: 3, borderWidth: 1, borderColor: "#e8efec" }, avatarSelected: { backgroundColor: "#087e69", borderColor: "#087e69" }, avatarText: { color: "#35443e", fontWeight: "700", fontSize: 11 }, avatarTextSelected: { color: "#fff" },
  message: { color: "#087e69", paddingVertical: 4 }, save: { backgroundColor: "#075e54", borderRadius: 14, minHeight: 52, alignItems: "center", justifyContent: "center", marginTop: 5 }, saveText: { color: "#fff", fontWeight: "800", fontSize: 16 },
});
