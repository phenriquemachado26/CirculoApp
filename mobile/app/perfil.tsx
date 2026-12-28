import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { requestApi } from "../lib/api";
import { sair } from "../lib/auth";

type Perfil = { nome_exibicao: string | null; apelido: string | null; avatar_slug: string | null };
const AVATARES = ["AV01", "AV02", "AV03", "AV04", "AV05", "AV06", "AV07", "AV08", "AV09", "AV10", "AV11", "AV12", "AV13", "AV14", "AV15"];

export default function PerfilScreen() {
  const router = useRouter();
  const [perfil, setPerfil] = useState<Perfil>({ nome_exibicao: "", apelido: "", avatar_slug: null });
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const carregar = useCallback(async () => {
    try {
      const result = await requestApi<{ perfil: Perfil | null }>("/api/mobile/perfil");
      if (result.perfil) setPerfil(result.perfil);
    } catch (err) {
      const text = err instanceof Error ? err.message : "Falha ao carregar perfil.";
      if (text.toLowerCase().includes("autenticado")) { await sair(); router.replace("/"); }
      else setMessage(text);
    } finally { setBusy(false); }
  }, [router]);
  useEffect(() => { void carregar(); }, [carregar]);
  async function salvar() {
    setSaving(true); setMessage("");
    try {
      await requestApi("/api/mobile/perfil", { method: "PUT", body: JSON.stringify({
        nomeExibicao: perfil.nome_exibicao ?? "", apelido: perfil.apelido ?? "", avatarSlug: perfil.avatar_slug ?? "",
      }) });
      setMessage("Perfil salvo.");
    } catch (err) { setMessage(err instanceof Error ? err.message : "Falha ao salvar perfil."); }
    finally { setSaving(false); }
  }
  async function logout() { await sair(); router.replace("/"); }
  if (busy) return <View style={styles.loading}><ActivityIndicator color="#087e69" /></View>;
  return <ScrollView contentContainerStyle={styles.page}>
    <View style={styles.top}><Text style={styles.brand}>CírculoApp</Text><Pressable onPress={logout}><Text style={styles.logout}>Sair</Text></Pressable></View>
    <View style={styles.nav}><Pressable onPress={() => router.push("/pessoas")} style={styles.navButton}><Text style={styles.navText}>Pessoas</Text></Pressable><Pressable onPress={() => router.push("/mapa")} style={styles.navButton}><Text style={styles.navText}>Mapa</Text></Pressable></View>
    <Text style={styles.title}>Seu perfil</Text>
    <Text style={styles.copy}>Escolha como você aparece para as pessoas do seu círculo.</Text>
    <View style={styles.card}>
      <Text style={styles.label}>Nome de exibição</Text>
      <TextInput accessibilityLabel="Nome de exibição" style={styles.input} value={perfil.nome_exibicao ?? ""} onChangeText={(value) => setPerfil({ ...perfil, nome_exibicao: value })} maxLength={100} />
      <Text style={styles.label}>Apelido</Text>
      <TextInput accessibilityLabel="Apelido" style={styles.input} value={perfil.apelido ?? ""} onChangeText={(value) => setPerfil({ ...perfil, apelido: value })} maxLength={50} />
      <Text style={styles.label}>Avatar</Text>
      <View style={styles.grid}>{AVATARES.map((avatar) => <Pressable key={avatar} accessibilityRole="button" accessibilityLabel={`Avatar ${avatar}`} accessibilityState={{ selected: perfil.avatar_slug === avatar }} onPress={() => setPerfil({ ...perfil, avatar_slug: avatar })} style={[styles.avatar, perfil.avatar_slug === avatar && styles.avatarSelected]}><Text style={[styles.avatarText, perfil.avatar_slug === avatar && styles.avatarTextSelected]}>{avatar}</Text></Pressable>)}</View>
      {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
      <Pressable disabled={saving} onPress={salvar} style={styles.save}>{saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Salvar perfil</Text>}</Pressable>
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: "center", alignItems: "center" },
  page: { padding: 22, paddingBottom: 48, gap: 12 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  nav: { flexDirection: "row", gap: 10 }, navButton: { backgroundColor: "#e7f2ed", borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10 }, navText: { color: "#087e69", fontWeight: "800" },
  brand: { color: "#087e69", fontWeight: "800", fontSize: 18 }, logout: { color: "#56645e", fontWeight: "700", padding: 8 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: "800", color: "#17221f" },
  copy: { color: "#52615c", fontSize: 15, lineHeight: 22, marginBottom: 8 },
  card: { backgroundColor: "#fff", borderRadius: 20, padding: 20, gap: 12, elevation: 1 },
  label: { color: "#34443e", fontWeight: "700", marginTop: 4 },
  input: { borderColor: "#d5ddd9", borderWidth: 1, borderRadius: 12, minHeight: 48, paddingHorizontal: 13, color: "#17221f" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  avatar: { width: 52, height: 44, borderRadius: 12, backgroundColor: "#eff4f1", alignItems: "center", justifyContent: "center" },
  avatarSelected: { backgroundColor: "#087e69" }, avatarText: { color: "#35443e", fontWeight: "700", fontSize: 12 }, avatarTextSelected: { color: "#fff" },
  message: { color: "#087e69", paddingVertical: 4 },
  save: { backgroundColor: "#087e69", borderRadius: 13, minHeight: 50, alignItems: "center", justifyContent: "center", marginTop: 8 },
  saveText: { color: "#fff", fontWeight: "800", fontSize: 16 },
});
