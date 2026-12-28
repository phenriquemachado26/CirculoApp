import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { useRouter } from "expo-router";
import { requestApi } from "../lib/api";
import { sair } from "../lib/auth";
import { sharingIsActive, startSharing, stopSharing } from "../lib/location";
type Point = { latitude: number; longitude: number; nome?: string; atualizadoEm?: string };
type MapData = { minha: Point | null; visiveis: Array<Point & { contaId: number; nome: string }> };

function mapHtml(points: Array<Point & { nome: string }>) {
  const encoded = JSON.stringify(points).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><style>html,body,#map{height:100%;margin:0}</style></head><body><div id="map"></div><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>const pts=${encoded};const center=pts.length?[pts[0].latitude,pts[0].longitude]:[-14.2,-51.9];const map=L.map('map').setView(center,pts.length?12:4);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);pts.forEach(p=>L.marker([p.latitude,p.longitude]).addTo(map).bindPopup(String(p.nome||'Pessoa').replace(/[<>]/g,'')));if(pts.length>1)map.fitBounds(pts.map(p=>[p.latitude,p.longitude]),{padding:[30,30]});</script></body></html>`;
}
export default function MapScreen() {
  const router = useRouter();
  const [data, setData] = useState<MapData>({ minha: null, visiveis: [] });
  const [active, setActive] = useState(false); const [busy, setBusy] = useState(true); const [working, setWorking] = useState(false); const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    try { setData(await requestApi<MapData>("/api/mobile/localizacao")); }
    catch (error) { const text = error instanceof Error ? error.message : "Falha ao carregar localizações."; if (text.toLowerCase().includes("autenticado")) { await sair(); router.replace("/"); } else setMessage(text); }
    finally { setBusy(false); }
  }, [router]);
  useEffect(() => { void load(); sharingIsActive().then(setActive); const timer = setInterval(() => { void load(); }, 30_000); return () => clearInterval(timer); }, [load]);
  async function toggleSharing() {
    setWorking(true); setMessage("");
    try { if (active) { await stopSharing(); setActive(false); setMessage("Compartilhamento interrompido. Sua última posição foi removida."); } else { await startSharing(); setActive(true); setMessage("Compartilhamento ativo, inclusive em segundo plano."); } await load(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível alterar o compartilhamento."); }
    finally { setWorking(false); }
  }
  const points = useMemo(() => [...(data.minha ? [{ ...data.minha, nome: "Minha localização" }] : []), ...data.visiveis], [data]);
  if (busy) return <View style={styles.loading}><ActivityIndicator color="#087e69" /></View>;
  return <View style={styles.page}>
    <View style={styles.top}><Pressable onPress={() => router.back()}><Text style={styles.back}>‹ Perfil</Text></Pressable><Text style={styles.brand}>CírculoApp</Text></View>
    <Text style={styles.title}>Mapa do círculo</Text>
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: active }} disabled={working} onPress={toggleSharing} style={[styles.toggle, active && styles.toggleActive]}>{working ? <ActivityIndicator color="#fff" /> : <Text style={styles.toggleText}>{active ? "Parar compartilhamento" : "Compartilhar minha localização"}</Text>}</Pressable>
    <Text style={styles.caption}>{active ? "Sua posição atualiza enquanto o compartilhamento estiver ativo. O Android mostra uma notificação persistente." : "O compartilhamento está pausado. Nenhuma posição nova será enviada."}</Text>
    {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
    <View style={styles.map}><WebView originWhitelist={["*"]} source={{ html: mapHtml(points) }} javaScriptEnabled /></View>
    <ScrollView style={styles.people} contentContainerStyle={styles.peopleContent}>{data.visiveis.length ? data.visiveis.map((person) => <View key={person.contaId} style={styles.person}><Text style={styles.personName}>{person.nome}</Text><Text style={styles.coords}>{person.latitude.toFixed(5)}, {person.longitude.toFixed(5)}</Text></View>) : <Text style={styles.empty}>Nenhuma pessoa do seu círculo está compartilhando agora.</Text>}{data.minha ? <Text style={styles.coords}>Sua última atualização: {new Date(data.minha.atualizadoEm ?? Date.now()).toLocaleTimeString()}</Text> : null}</ScrollView>
  </View>;
}
const styles = StyleSheet.create({ loading: { flex: 1, justifyContent: "center", alignItems: "center" }, page: { flex: 1, paddingHorizontal: 18, paddingTop: 20, paddingBottom: 12, gap: 9 }, top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, back: { color: "#087e69", fontWeight: "700" }, brand: { color: "#087e69", fontWeight: "800" }, title: { fontSize: 27, fontWeight: "800", color: "#17221f" }, toggle: { minHeight: 50, borderRadius: 13, paddingHorizontal: 16, justifyContent: "center", alignItems: "center", backgroundColor: "#087e69" }, toggleActive: { backgroundColor: "#a3382c" }, toggleText: { color: "#fff", fontWeight: "800" }, caption: { color: "#52615c", fontSize: 13, lineHeight: 19 }, message: { color: "#087e69", fontSize: 13 }, map: { flex: 1, minHeight: 220, borderRadius: 15, overflow: "hidden", backgroundColor: "#e6eeea" }, people: { maxHeight: 120 }, peopleContent: { gap: 8, paddingVertical: 3 }, person: { backgroundColor: "#fff", borderRadius: 10, padding: 10 }, personName: { fontWeight: "700", color: "#22312b" }, coords: { color: "#65736d", fontSize: 12 }, empty: { color: "#68756f", paddingVertical: 7 } });
