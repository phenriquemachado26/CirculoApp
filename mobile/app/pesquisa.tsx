import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { useRouter } from "expo-router";
import Constants from "expo-constants";
import { requestApi } from "../lib/api";
import { sair } from "../lib/auth";

type Person = { vinculoId: number; contaId: number; nome: string; email: string; avatarSlug: string | null };
type RoutePoint = { latitude: number; longitude: number; precisao: number | null; registradoEm: string };
type PeopleResponse = { vejo: Person[] };
type RouteResponse = { pessoa: Person; pontos: RoutePoint[] };
const MAP_ORIGIN = (Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? "https://metric-deeppink-squid-10.hostingersite.com";
const MAP_USER_AGENT = `CirculoApp/${Constants.expoConfig?.version ?? "1.0.9"} (+${MAP_ORIGIN})`;
const PERIODS = [
  { hours: 1, label: "1 hora" }, { hours: 6, label: "6 horas" },
  { hours: 24, label: "24 horas" }, { hours: 168, label: "7 dias" },
] as const;
const AVATAR_EMOJI: Record<string, string> = {
  AV01: "👨", AV02: "👩", AV03: "👨‍❤️‍👨", AV04: "👩‍❤️‍👨", AV05: "👦", AV06: "👧",
  AV07: "👴", AV08: "👵", AV09: "🧔", AV10: "👩", AV11: "🧑", AV12: "👧",
  AV13: "👦", AV14: "👧", AV15: "👥",
};

function routeMapHtml(points: RoutePoint[]) {
  const encoded = JSON.stringify(points).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><style>html,body,#map{height:100%;margin:0;background:#edf3f0}#map{position:relative}.fallback{position:absolute;inset:0;overflow:hidden;background-color:#e7eeeb;background-image:linear-gradient(30deg,transparent 48%,#d5e2da 49%,#d5e2da 51%,transparent 52%),linear-gradient(120deg,transparent 48%,#d5e2da 49%,#d5e2da 51%,transparent 52%);background-size:80px 80px}.fallback img{position:absolute;width:256px;height:256px}.route-line{fill:none;stroke:#087e69;stroke-width:6;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 1px 2px #fff)}.route-dot{position:absolute;z-index:3;width:15px;height:15px;margin:-8px;border:3px solid white;border-radius:50%;background:#087e69;box-shadow:0 1px 5px #17352b99}.route-dot.end{background:#d14336}.attribution{position:absolute;right:4px;bottom:2px;z-index:4;padding:2px 5px;background:#ffffffe6;color:#34443e;font:10px system-ui}</style></head><body><div id="map"></div><script>const pts=${encoded};const coords=pts.map(p=>[Number(p.latitude),Number(p.longitude)]);let map=null;const host=document.getElementById('map');const project=(p,z)=>{const world=256*Math.pow(2,z),lat=Number(p.latitude),lon=Number(p.longitude);return{x:(lon+180)/360*world,y:(1-Math.log(Math.tan(lat*Math.PI/180)+1/Math.cos(lat*Math.PI/180))/Math.PI)/2*world}};const fallback=()=>{host.innerHTML='<div class="fallback" id="fallback"></div><div class="attribution">© OpenStreetMap</div>';const layer=document.getElementById('fallback');if(!pts.length)return;let zoom=16;let positions;let minX,maxX,minY,maxY;for(;zoom>=3;zoom--){positions=pts.map(p=>project(p,zoom));minX=Math.min(...positions.map(p=>p.x));maxX=Math.max(...positions.map(p=>p.x));minY=Math.min(...positions.map(p=>p.y));maxY=Math.max(...positions.map(p=>p.y));if(maxX-minX<host.clientWidth-70&&maxY-minY<host.clientHeight-70)break}const left=(minX+maxX-host.clientWidth)/2,top=(minY+maxY-host.clientHeight)/2;const sx=Math.floor(left/256),sy=Math.floor(top/256),ex=Math.ceil((left+host.clientWidth)/256),ey=Math.ceil((top+host.clientHeight)/256);for(let x=sx;x<ex;x++)for(let y=sy;y<ey;y++){const img=document.createElement('img');img.src='https://tile.openstreetmap.org/'+zoom+'/'+x+'/'+y+'.png';img.style.left=(x*256-left)+'px';img.style.top=(y*256-top)+'px';layer.appendChild(img)}const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width',host.clientWidth);svg.setAttribute('height',host.clientHeight);svg.style.cssText='position:absolute;inset:0;z-index:2;pointer-events:none';const line=document.createElementNS('http://www.w3.org/2000/svg','polyline');line.setAttribute('class','route-line');line.setAttribute('points',positions.map(p=>(p.x-left)+','+(p.y-top)).join(' '));svg.appendChild(line);layer.appendChild(svg);positions.forEach((p,i)=>{const dot=document.createElement('div');dot.className='route-dot'+(i===positions.length-1?' end':'');dot.style.left=(p.x-left)+'px';dot.style.top=(p.y-top)+'px';layer.appendChild(dot)})};if(window.L&&coords.length){map=L.map('map',{zoomControl:true}).setView(coords[coords.length-1],14);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);const path=L.polyline(coords,{color:'#087e69',weight:5,opacity:.9}).addTo(map);L.circleMarker(coords[0],{radius:7,color:'#fff',weight:3,fillColor:'#087e69',fillOpacity:1}).addTo(map);L.circleMarker(coords[coords.length-1],{radius:8,color:'#fff',weight:3,fillColor:'#d14336',fillOpacity:1}).addTo(map);if(coords.length>1)map.fitBounds(path.getBounds(),{padding:[36,36]})}else{requestAnimationFrame(()=>requestAnimationFrame(fallback))}</script></body></html>`;
}

export default function PesquisaScreen() {
  const router = useRouter();
  const [people, setPeople] = useState<Person[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [hours, setHours] = useState<number>(24);
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [busyPeople, setBusyPeople] = useState(true);
  const [busyRoute, setBusyRoute] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    requestApi<PeopleResponse>("/api/mobile/pessoas")
      .then((result) => {
        if (cancelled) return;
        setPeople(result.vejo);
        if (result.vejo.length) setSelectedId(result.vejo[0].contaId);
      })
      .catch(async (error) => {
        if (cancelled) return;
        const text = error instanceof Error ? error.message : "Não foi possível carregar as pessoas.";
        setMessage(text);
        if (text.toLowerCase().includes("autenticado")) { await sair(); router.replace("/"); }
      })
      .finally(() => { if (!cancelled) setBusyPeople(false); });
    return () => { cancelled = true; };
  }, [router]);

  useEffect(() => {
    if (selectedId == null) { setRoute(null); return; }
    let cancelled = false;
    const fim = new Date();
    const inicio = new Date(fim.getTime() - hours * 3_600_000);
    const params = new URLSearchParams({ contaId: String(selectedId), inicio: inicio.toISOString(), fim: fim.toISOString() });
    setBusyRoute(true);
    setMessage("");
    requestApi<RouteResponse>(`/api/mobile/localizacao/historico?${params}`)
      .then((result) => { if (!cancelled) setRoute(result); })
      .catch((error) => { if (!cancelled) setMessage(error instanceof Error ? error.message : "Não foi possível buscar o percurso."); })
      .finally(() => { if (!cancelled) setBusyRoute(false); });
    return () => { cancelled = true; };
  }, [selectedId, hours]);

  const selected = useMemo(() => people.find((person) => person.contaId === selectedId) ?? null, [people, selectedId]);
  const firstTime = route?.pontos.length ? new Date(route.pontos[0].registradoEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : null;
  const lastTime = route?.pontos.length ? new Date(route.pontos[route.pontos.length - 1].registradoEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : null;

  return <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}><ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
    <View style={styles.top}><Pressable onPress={() => router.replace("/mapa")}><Text style={styles.brand}>CírculoApp</Text></Pressable><Pressable onPress={async () => { await sair(); router.replace("/"); }}><Text style={styles.logout}>Sair</Text></Pressable></View>
    <View style={styles.nav}><Pressable onPress={() => router.replace("/mapa")} style={styles.navButton}><MaterialCommunityIcons name="map-marker-radius" size={18} color="#087e69"/><Text style={styles.navText}>Mapa</Text></Pressable><Pressable onPress={() => router.push("/pessoas")} style={styles.navButton}><MaterialCommunityIcons name="account-multiple" size={18} color="#087e69"/><Text style={styles.navText}>Pessoas</Text></Pressable><View style={[styles.navButton, styles.navActive]}><MaterialCommunityIcons name="timeline-clock-outline" size={18} color="#fff"/><Text style={[styles.navText, styles.navActiveText]}>Pesquisa</Text></View></View>
    <Text style={styles.title}>Pesquisa de percursos</Text><Text style={styles.copy}>Escolha uma pessoa e um período para ver o caminho compartilhado.</Text>

    <Text style={styles.sectionLabel}>PESSOAS</Text>
    {busyPeople ? <ActivityIndicator color="#087e69" /> : people.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.peopleRow}>{people.map((person) => { const active = selectedId === person.contaId; return <Pressable key={person.contaId} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => setSelectedId(person.contaId)} style={[styles.personChip, active && styles.personChipActive]}><Text style={styles.avatar}>{AVATAR_EMOJI[person.avatarSlug ?? ""] ?? "🙂"}</Text><Text numberOfLines={1} style={[styles.personName, active && styles.personNameActive]}>{person.nome}</Text></Pressable>; })}</ScrollView> : <View style={styles.empty}><MaterialCommunityIcons name="account-search-outline" size={25} color="#718079"/><Text style={styles.emptyText}>Nenhuma pessoa compartilha localização com você ainda.</Text></View>}

    <Text style={styles.sectionLabel}>PERÍODO</Text>
    <View style={styles.periods}>{PERIODS.map((period) => { const active = hours === period.hours; return <Pressable key={period.hours} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => setHours(period.hours)} style={[styles.period, active && styles.periodActive]}><Text style={[styles.periodText, active && styles.periodTextActive]}>{period.label}</Text></Pressable>; })}</View>

    <View style={styles.routeHeading}><Text style={styles.routeTitle}>{selected?.nome ?? "Percurso"}</Text>{busyRoute ? <ActivityIndicator size="small" color="#087e69"/> : null}</View>
    {route?.pontos.length ? <Text style={styles.routeMeta}>{route.pontos.length} pontos · {firstTime}–{lastTime}</Text> : null}
    <View style={styles.map}>{route?.pontos.length ? <WebView key={`${selectedId}-${hours}`} originWhitelist={["*"]} source={{ html: routeMapHtml(route.pontos), baseUrl: MAP_ORIGIN }} javaScriptEnabled userAgent={MAP_USER_AGENT} /> : <View style={styles.mapEmpty}>{busyRoute ? <ActivityIndicator size="large" color="#087e69"/> : <><MaterialCommunityIcons name="map-marker-path" size={30} color="#7a8c84"/><Text style={styles.emptyText}>{selected ? `Nenhum percurso de ${selected.nome} nesse período.` : "Selecione uma pessoa para pesquisar o percurso."}</Text></>}</View>}</View>
    {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
    <Text style={styles.privacy}>O histórico é guardado por até 7 dias, somente enquanto a pessoa compartilha a localização.</Text>
  </ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1 }, page: { padding: 18, paddingBottom: 34, gap: 10 }, top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, brand: { color: "#075e54", fontWeight: "900", fontSize: 19 }, logout: { color: "#52615c", fontWeight: "700", padding: 8 },
  nav: { flexDirection: "row", backgroundColor: "#e8efec", borderRadius: 15, padding: 4, gap: 3 }, navButton: { flex: 1, minHeight: 41, borderRadius: 11, flexDirection: "row", gap: 5, alignItems: "center", justifyContent: "center" }, navActive: { backgroundColor: "#075e54" }, navText: { color: "#176b5d", fontWeight: "700", fontSize: 12 }, navActiveText: { color: "#fff" },
  title: { fontSize: 26, lineHeight: 32, fontWeight: "800", color: "#17221f", letterSpacing: -0.5 }, copy: { color: "#52615c", lineHeight: 20 }, sectionLabel: { color: "#718079", fontSize: 11, fontWeight: "800", letterSpacing: 1, marginTop: 2 }, peopleRow: { gap: 8, paddingVertical: 2 }, personChip: { width: 102, minHeight: 83, alignItems: "center", justifyContent: "center", gap: 3, backgroundColor: "#fff", borderRadius: 15, borderWidth: 1, borderColor: "#e0e9e5", paddingHorizontal: 6 }, personChipActive: { backgroundColor: "#eaf5f1", borderColor: "#087e69", borderWidth: 2 }, avatar: { fontSize: 29, lineHeight: 35 }, personName: { maxWidth: 90, color: "#35443e", fontWeight: "700", fontSize: 11 }, personNameActive: { color: "#075e54" },
  periods: { flexDirection: "row", gap: 6 }, period: { flex: 1, minHeight: 37, borderRadius: 11, borderWidth: 1, borderColor: "#dce5e1", backgroundColor: "#fff", alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }, periodActive: { borderColor: "#087e69", backgroundColor: "#087e69" }, periodText: { color: "#52615c", fontSize: 11, fontWeight: "700" }, periodTextActive: { color: "#fff" }, routeHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 3 }, routeTitle: { color: "#17221f", fontSize: 17, fontWeight: "800" }, routeMeta: { color: "#718079", fontSize: 12 }, map: { height: 330, borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: "#e0e9e5", backgroundColor: "#e7eeeb" }, mapEmpty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 20 }, empty: { minHeight: 82, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#fff", borderRadius: 15, padding: 14 }, emptyText: { flexShrink: 1, color: "#61716a", textAlign: "center", lineHeight: 19 }, message: { color: "#a3382c", fontSize: 13 }, privacy: { color: "#718079", fontSize: 11, lineHeight: 16, textAlign: "center" },
});
