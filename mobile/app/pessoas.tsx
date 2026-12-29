import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { requestApi } from "../lib/api";
import { sair } from "../lib/auth";

type Person = { vinculoId: number; nome: string; email: string };
type Invite = { id: number; solicitanteNome: string; tipo: string; destinatarioEmail?: string; status?: string };
type PeopleData = { vejo: Person[]; meVeem: Person[]; recebidos: Invite[]; enviados: Invite[] };

export default function PeopleScreen() {
  const router = useRouter();
  const [data, setData] = useState<PeopleData>({ vejo: [], meVeem: [], recebidos: [], enviados: [] });
  const [email, setEmail] = useState(""); const [busy, setBusy] = useState(true); const [saving, setSaving] = useState(false); const [message, setMessage] = useState("");
  const [expanded, setExpanded] = useState({ vejo: false, meVeem: false });
  const load = useCallback(async () => {
    try { setData(await requestApi<PeopleData>("/api/mobile/pessoas")); }
    catch (error) {
      const text = error instanceof Error ? error.message : "Falha ao carregar vínculos.";
      if (text.toLowerCase().includes("autenticado")) { await sair(); router.replace("/"); } else setMessage(text);
    } finally { setBusy(false); }
  }, [router]);
  useEffect(() => { void load(); }, [load]);
  async function action(body: object, success: string) {
    setSaving(true); setMessage("");
    try { await requestApi("/api/mobile/pessoas", { method: "POST", body: JSON.stringify(body) }); setMessage(success); await load(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível concluir."); }
    finally { setSaving(false); }
  }
  if (busy) return <SafeAreaView style={styles.loading}><ActivityIndicator color="#087e69" /></SafeAreaView>;
  return <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}><ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
    <View style={styles.top}><Pressable onPress={() => router.replace("/mapa")}><Text style={styles.brand}>CírculoApp</Text></Pressable><Pressable onPress={async () => { await sair(); router.replace("/"); }}><Text style={styles.back}>Sair</Text></Pressable></View>
    <View style={styles.nav}><Pressable onPress={() => router.replace("/mapa")} style={styles.navButton}><MaterialCommunityIcons name="map-marker-radius" size={18} color="#087e69"/><Text style={styles.navText}>Mapa</Text></Pressable><View style={[styles.navButton, styles.navActive]}><MaterialCommunityIcons name="account-multiple" size={18} color="#fff"/><Text style={[styles.navText, styles.navActiveText]}>Pessoas</Text></View><Pressable onPress={() => router.push("/pesquisa")} style={styles.navButton}><MaterialCommunityIcons name="timeline-clock-outline" size={18} color="#087e69"/><Text style={styles.navText}>Pesquisa</Text></Pressable></View>
    <Text style={styles.title}>Pessoas</Text><Text style={styles.copy}>Convide pessoas e compartilhe.</Text>
    <View style={styles.card}><Text style={styles.heading}>Convidar alguém</Text><TextInput accessibilityLabel="Email" autoCapitalize="none" keyboardType="email-address" placeholder="email@exemplo.com" style={styles.input} value={email} onChangeText={setEmail} />
      <Pressable disabled={saving} onPress={() => action({ acao: "convidar", email }, "Convite enviado.").then(() => setEmail(""))} style={styles.button}><Text style={styles.buttonText}>{saving ? "Enviando…" : "Enviar convite"}</Text></Pressable></View>
    {data.recebidos.length ? <View style={styles.card}><Text style={styles.heading}>Convites recebidos</Text>{data.recebidos.map((invite) => <View key={invite.id} style={styles.row}><Text style={styles.person}>{invite.solicitanteNome}</Text><View style={styles.actions}><Pressable onPress={() => action({ acao: "responder", conviteId: invite.id, aceitar: true }, "Convite aceito.")} style={styles.smallButton}><Text style={styles.buttonText}>Aceitar</Text></Pressable><Pressable onPress={() => action({ acao: "responder", conviteId: invite.id, aceitar: false }, "Convite recusado.")}><Text style={styles.reject}>Recusar</Text></Pressable></View></View>)}</View> : null}
    <View style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded.vejo }} onPress={() => setExpanded((current) => ({ ...current, vejo: !current.vejo }))} style={styles.expandHeader}><Text style={styles.heading}>Quem eu vejo</Text><View style={styles.expandRight}><Text style={styles.count}>{data.vejo.length}</Text><MaterialCommunityIcons name={expanded.vejo ? "chevron-up" : "chevron-down"} size={22} color="#52615c"/></View></Pressable>
      {expanded.vejo ? data.vejo.length ? data.vejo.map((person) => <View key={person.vinculoId} style={styles.row}><View><Text style={styles.person}>{person.nome}</Text><Text style={styles.email}>{person.email}</Text></View></View>) : <Text style={styles.empty}>Nenhum compartilhamento ativo.</Text> : null}
    </View>
    <View style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded.meVeem }} onPress={() => setExpanded((current) => ({ ...current, meVeem: !current.meVeem }))} style={styles.expandHeader}><Text style={styles.heading}>Quem me vê</Text><View style={styles.expandRight}><Text style={styles.count}>{data.meVeem.length}</Text><MaterialCommunityIcons name={expanded.meVeem ? "chevron-up" : "chevron-down"} size={22} color="#52615c"/></View></Pressable>
      {expanded.meVeem ? data.meVeem.length ? data.meVeem.map((person) => <View key={person.vinculoId} style={styles.row}><View><Text style={styles.person}>{person.nome}</Text><Text style={styles.email}>{person.email}</Text></View><Pressable onPress={() => action({ acao: "revogar", vinculoId: person.vinculoId }, "Compartilhamento interrompido.")}><Text style={styles.reject}>Revogar</Text></Pressable></View>) : <Text style={styles.empty}>Você ainda não compartilha com ninguém.</Text> : null}
    </View>
    {data.enviados.length ? <View style={styles.card}><Text style={styles.heading}>Convites enviados</Text>{data.enviados.map((invite, index) => <Text key={`${invite.id}-${index}`} style={styles.email}>{invite.destinatarioEmail} · {invite.status}</Text>)}</View> : null}
    {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
  </ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1 }, loading: { flex: 1, justifyContent: "center", alignItems: "center" }, page: { padding: 20, paddingBottom: 48, gap: 12 }, top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, back: { color: "#52615c", fontWeight: "700", padding: 8 }, brand: { color: "#075e54", fontWeight: "900", fontSize: 19 }, nav: { flexDirection: "row", backgroundColor: "#e8efec", borderRadius: 15, padding: 4, gap: 3, marginBottom: 4 }, navButton: { flex: 1, minHeight: 42, borderRadius: 11, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center" }, navActive: { backgroundColor: "#075e54" }, navText: { color: "#176b5d", fontWeight: "700", fontSize: 13 }, navActiveText: { color: "#fff" }, title: { fontSize: 30, fontWeight: "800", color: "#17221f", letterSpacing: -0.6 }, copy: { color: "#52615c", lineHeight: 21 }, card: { backgroundColor: "#fff", borderRadius: 20, padding: 17, gap: 12, elevation: 2, shadowColor: "#173e33", shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }, expandHeader: { minHeight: 25, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, expandRight: { flexDirection: "row", alignItems: "center", gap: 7 }, count: { color: "#68756f", fontWeight: "700", fontSize: 13 }, heading: { fontWeight: "800", fontSize: 17, color: "#17221f" }, input: { borderWidth: 1, borderColor: "#dce5e1", backgroundColor: "#fbfcfb", borderRadius: 13, minHeight: 50, paddingHorizontal: 13 }, button: { backgroundColor: "#075e54", minHeight: 48, borderRadius: 13, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 }, buttonText: { color: "#fff", fontWeight: "700" }, row: { borderTopWidth: 1, borderColor: "#eef1ef", paddingTop: 12, gap: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, person: { fontWeight: "700", color: "#22312b" }, email: { color: "#65736d", fontSize: 13, marginTop: 3 }, empty: { color: "#68756f" }, actions: { flexDirection: "row", alignItems: "center", gap: 14 }, smallButton: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 10, backgroundColor: "#087e69" }, reject: { color: "#9b3329", fontWeight: "700" }, message: { color: "#087e69" } });
