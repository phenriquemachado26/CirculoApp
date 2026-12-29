import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { requestApi } from "../lib/api";
import { sair } from "../lib/auth";

type Perfil = { nome_exibicao: string | null; apelido: string | null; avatar_slug: string | null };
const AVATARES = [
  ["AV01", "Pai", "👨"], ["AV02", "Mãe", "👩"], ["AV03", "Esposo", "👨‍❤️‍👨"],
  ["AV04", "Esposa", "👩‍❤️‍👨"], ["AV05", "Filho", "👦"], ["AV06", "Filha", "👧"],
  ["AV07", "Avô", "👴"], ["AV08", "Avó", "👵"], ["AV09", "Tio", "🧔"],
  ["AV10", "Tia", "👩"], ["AV11", "Sobrinho", "🧑"], ["AV12", "Sobrinha", "👧"],
  ["AV13", "Neto", "👦"], ["AV14", "Neta", "👧"], ["AV15", "Outros", "👥"],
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
  return <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}><View style={styles.page}>
    <View style={styles.top}><Pressable onPress={() => router.replace("/mapa")}><Text style={styles.brand}>CírculoApp</Text></Pressable><Pressable onPress={async () => { await sair(); router.replace("/"); }}><Text style={styles.logout}>Sair</Text></Pressable></View>
    <View style={styles.nav}><Pressable onPress={() => router.replace("/mapa")} style={styles.navButton}><MaterialCommunityIcons name="map-marker-radius" size={18} color="#087e69"/><Text style={styles.navText}>Mapa</Text></Pressable><Pressable onPress={() => router.push("/pessoas")} style={styles.navButton}><MaterialCommunityIcons name="account-multiple" size={18} color="#087e69"/><Text style={styles.navText}>Pessoas</Text></Pressable><Pressable onPress={() => router.push("/pesquisa")} style={styles.navButton}><MaterialCommunityIcons name="timeline-clock-outline" size={18} color="#087e69"/><Text style={styles.navText}>Pesquisa</Text></Pressable></View>
    <Text style={styles.title}>Seu perfil</Text><Text style={styles.copy}>Escolha seu nome e avatar.</Text>
    <View style={styles.card}>
      <Text style={styles.label}>Nome de exibição</Text><TextInput accessibilityLabel="Nome de exibição" style={styles.input} value={perfil.nome_exibicao ?? ""} onChangeText={(value) => setPerfil({ ...perfil, nome_exibicao: value })} maxLength={100} placeholder="Seu nome" placeholderTextColor="#87938d" />
      <Text style={styles.label}>Apelido</Text><TextInput accessibilityLabel="Apelido" style={styles.input} value={perfil.apelido ?? ""} onChangeText={(value) => setPerfil({ ...perfil, apelido: value })} maxLength={50} placeholder="Como seu círculo chama você" placeholderTextColor="#87938d" />
      <Text style={styles.label}>Seu avatar</Text><View style={styles.grid}>{AVATARES.map(([slug, rotulo, emoji]) => { const selected = perfil.avatar_slug === slug; return <Pressable key={slug} accessibilityRole="button" accessibilityLabel={rotulo} accessibilityState={{ selected }} onPress={() => setPerfil({ ...perfil, avatar_slug: slug })} style={[styles.avatar, selected && styles.avatarSelected]}><Text style={styles.avatarEmoji}>{emoji}</Text><Text numberOfLines={1} style={[styles.avatarText, selected && styles.avatarTextSelected]}>{rotulo}</Text></Pressable>; })}</View>
      {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}<Pressable disabled={saving} onPress={salvar} style={styles.save}>{saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Salvar perfil</Text>}</Pressable>
    </View>
  </View></SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1 }, loading: { flex: 1, justifyContent: "center", alignItems: "center" }, page: { flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10, gap: 8 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, brand: { color: "#075e54", fontWeight: "900", fontSize: 19, letterSpacing: -0.4 }, logout: { color: "#52615c", fontWeight: "700", padding: 8 },
  nav: { flexDirection: "row", backgroundColor: "#e8efec", borderRadius: 15, padding: 4, gap: 4 }, navButton: { flex: 1, minHeight: 40, borderRadius: 11, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center" }, navText: { color: "#176b5d", fontWeight: "700", fontSize: 13 },
  title: { fontSize: 25, lineHeight: 30, fontWeight: "800", color: "#152721", letterSpacing: -0.5, marginTop: 2 }, copy: { color: "#52615c", fontSize: 14, lineHeight: 19 },
  card: { backgroundColor: "#fff", borderRadius: 18, padding: 13, gap: 6, elevation: 2, shadowColor: "#173e33", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } }, label: { color: "#34443e", fontWeight: "700", fontSize: 13, marginTop: 2 }, input: { borderColor: "#dce5e1", borderWidth: 1, backgroundColor: "#fbfcfb", borderRadius: 11, minHeight: 42, paddingHorizontal: 12, color: "#17221f", fontSize: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 5, marginTop: 1 }, avatar: { width: "18.5%", height: 49, borderRadius: 11, backgroundColor: "#f1f6f4", alignItems: "center", justifyContent: "center", gap: 1, borderWidth: 1, borderColor: "#e8efec" }, avatarSelected: { backgroundColor: "#087e69", borderColor: "#087e69" }, avatarEmoji: { fontSize: 20, lineHeight: 24 }, avatarText: { color: "#35443e", fontWeight: "700", fontSize: 9 }, avatarTextSelected: { color: "#fff" },
  message: { color: "#087e69", paddingVertical: 2, fontSize: 12 }, save: { backgroundColor: "#075e54", borderRadius: 12, minHeight: 43, alignItems: "center", justifyContent: "center", marginTop: 1 }, saveText: { color: "#fff", fontWeight: "800", fontSize: 15 },
});
