"use client";

import dynamic from "next/dynamic";
import type { LocalizacaoPessoa } from "@/lib/actions/localizacao";

// Leaflet acessa `window`/`document` na importação do módulo — quebra em
// SSR. `ssr: false` só é permitido a partir de um Client Component (este
// wrapper), nunca diretamente de um Server Component como `app/mapa/page.tsx`.
const MapaVinculos = dynamic(() => import("./MapaVinculos"), {
  ssr: false,
  loading: () => (
    <div className="flex h-96 items-center justify-center rounded-lg border border-border bg-muted/30 text-sm text-muted-foreground">
      Carregando mapa...
    </div>
  ),
});

export default function MapaVinculosClient({
  pessoasIniciais,
}: {
  pessoasIniciais: LocalizacaoPessoa[];
}) {
  return <MapaVinculos pessoasIniciais={pessoasIniciais} />;
}
