import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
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
  if (busy) return <View style={styles.loading}><ActivityIndicator color="#087e69" /></View>;
  return <ScrollView contentContainerStyle={styles.page}>
    <View style={styles.top}><Pressable onPress={() => router.back()}><Text style={styles.back}>‹ Perfil</Text></Pressable><Text style={styles.brand}>CírculoApp</Text></View>
    <Text style={styles.title}>Pessoas</Text><Text style={styles.copy}>Cada vínculo é direcional: aceitar alguém compartilhar não ativa automaticamente o sentido inverso.</Text>
    <View style={styles.card}><Text style={styles.heading}>Convidar alguém</Text><TextInput accessibilityLabel="Email" autoCapitalize="none" keyboardType="email-address" placeholder="email@exemplo.com" style={styles.input} value={email} onChangeText={setEmail} />
      <Pressable disabled={saving} onPress={() => action({ acao: "convidar", email }, "Convite enviado.").then(() => setEmail(""))} style={styles.button}><Text style={styles.buttonText}>{saving ? "Enviando…" : "Enviar convite"}</Text></Pressable></View>
    {data.recebidos.length ? <View style={styles.card}><Text style={styles.heading}>Convites recebidos</Text>{data.recebidos.map((invite) => <View key={invite.id} style={styles.row}><Text style={styles.person}>{invite.solicitanteNome}</Text><View style={styles.actions}><Pressable onPress={() => action({ acao: "responder", conviteId: invite.id, aceitar: true }, "Convite aceito.")} style={styles.smallButton}><Text style={styles.buttonText}>Aceitar</Text></Pressable><Pressable onPress={() => action({ acao: "responder", conviteId: invite.id, aceitar: false }, "Convite recusado.")}><Text style={styles.reject}>Recusar</Text></Pressable></View></View>)}</View> : null}
    <View style={styles.card}><Text style={styles.heading}>Quem eu vejo</Text>{data.vejo.length ? data.vejo.map((person) => <View key={person.vinculoId} style={styles.row}><View><Text style={styles.person}>{person.nome}</Text><Text style={styles.email}>{person.email}</Text></View></View>) : <Text style={styles.empty}>Nenhum compartilhamento ativo.</Text>}</View>
    <View style={styles.card}><Text style={styles.heading}>Quem me vê</Text>{data.meVeem.length ? data.meVeem.map((person) => <View key={person.vinculoId} style={styles.row}><View><Text style={styles.person}>{person.nome}</Text><Text style={styles.email}>{person.email}</Text></View><Pressable onPress={() => action({ acao: "revogar", vinculoId: person.vinculoId }, "Compartilhamento interrompido.")}><Text style={styles.reject}>Revogar</Text></Pressable></View>) : <Text style={styles.empty}>Você ainda não compartilha com ninguém.</Text>}</View>
    {data.enviados.length ? <View style={styles.card}><Text style={styles.heading}>Convites enviados</Text>{data.enviados.map((invite, index) => <Text key={`${invite.id}-${index}`} style={styles.email}>{invite.destinatarioEmail} · {invite.status}</Text>)}</View> : null}
    {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
  </ScrollView>;
}
const styles = StyleSheet.create({ loading: { flex: 1, justifyContent: "center", alignItems: "center" }, page: { padding: 22, paddingBottom: 48, gap: 14 }, top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, back: { color: "#087e69", fontWeight: "700" }, brand: { color: "#087e69", fontWeight: "800" }, title: { fontSize: 30, fontWeight: "800", color: "#17221f" }, copy: { color: "#52615c", lineHeight: 21 }, card: { backgroundColor: "#fff", borderRadius: 18, padding: 17, gap: 12, elevation: 1 }, heading: { fontWeight: "800", fontSize: 17, color: "#17221f" }, input: { borderWidth: 1, borderColor: "#d5ddd9", borderRadius: 12, minHeight: 46, paddingHorizontal: 12 }, button: { backgroundColor: "#087e69", minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 }, buttonText: { color: "#fff", fontWeight: "700" }, row: { borderTopWidth: 1, borderColor: "#eef1ef", paddingTop: 12, gap: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, person: { fontWeight: "700", color: "#22312b" }, email: { color: "#65736d", fontSize: 13, marginTop: 3 }, empty: { color: "#68756f" }, actions: { flexDirection: "row", alignItems: "center", gap: 14 }, smallButton: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 10, backgroundColor: "#087e69" }, reject: { color: "#9b3329", fontWeight: "700" }, message: { color: "#087e69" } });
