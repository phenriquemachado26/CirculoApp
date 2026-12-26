"use client";

import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { listarLocalizacoesVisiveis, type LocalizacaoPessoa } from "@/lib/actions/localizacao";

// Bug conhecido do Leaflet com bundlers (webpack): os ícones padrão usam
// caminhos relativos que não resolvem depois do bundling. Mitigado
// apontando para o CDN (unpkg), mesma versão instalada (ver docs/Memoria.md).
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })
  ._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface MapaVinculosProps {
  pessoasIniciais: LocalizacaoPessoa[];
}

// RN-MAPA-002: só a última posição conhecida, sem histórico — "tempo real"
// aqui é busca periódica (polling), não WebSocket/SSE (ver ADR-016).
const INTERVALO_POLLING_MS = 20_000;

const CENTRO_PADRAO: [number, number] = [-14.235, -51.9253]; // centro do Brasil

export default function MapaVinculos({ pessoasIniciais }: MapaVinculosProps) {
  const [pessoas, setPessoas] = useState(pessoasIniciais);
  const intervaloRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervaloRef.current = setInterval(async () => {
      try {
        const atualizadas = await listarLocalizacoesVisiveis();
        setPessoas(atualizadas);
      } catch {
        // Falha pontual de polling não deve quebrar o mapa já exibido.
      }
    }, INTERVALO_POLLING_MS);

    return () => {
      if (intervaloRef.current) clearInterval(intervaloRef.current);
    };
  }, []);

  if (pessoas.length === 0) {
    return (
      <div className="flex h-80 items-center justify-center rounded-lg border border-border bg-muted/30 text-center text-sm text-muted-foreground p-6">
        Quando alguém com vínculo ativo compartilhar a localização com você,
        ela aparecerá aqui.
      </div>
    );
  }

  const centro: [number, number] = [pessoas[0].latitude, pessoas[0].longitude];

  return (
    <div className="h-96 overflow-hidden rounded-lg border border-border">
      <MapContainer
        center={centro ?? CENTRO_PADRAO}
        zoom={13}
        scrollWheelZoom
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {pessoas.map((pessoa) => (
          <Marker key={pessoa.contaId} position={[pessoa.latitude, pessoa.longitude]}>
            <Popup>
              <strong>{pessoa.nome}</strong>
              <br />
              Última atualização: {formatarRelativo(pessoa.atualizadoEm)}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

function formatarRelativo(isoString: string): string {
  const segundos = Math.max(
    0,
    Math.round((Date.now() - new Date(isoString).getTime()) / 1000)
  );
  if (segundos < 60) return "agora mesmo";
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.round(minutos / 60);
  return `há ${horas} h`;
}
