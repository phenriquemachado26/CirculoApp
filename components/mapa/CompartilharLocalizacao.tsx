"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { MapPin, MapPinOff } from "lucide-react";
import {
  atualizarMinhaLocalizacao,
  pararCompartilhamento,
} from "@/lib/actions/localizacao";

interface CompartilharLocalizacaoProps {
  compartilhandoInicial: boolean;
  atualizadoEmInicial: string | null;
}

// RN-PRIV-001: só reenvia a posição no máximo a cada N segundos, mesmo que o
// navegador dispare `watchPosition` com mais frequência — evita sobrecarregar
// o servidor sem prometer nenhum "tempo real" mais fino do que isso.
const INTERVALO_MINIMO_ENVIO_MS = 10_000;

export default function CompartilharLocalizacao({
  compartilhandoInicial,
  atualizadoEmInicial,
}: CompartilharLocalizacaoProps) {
  const [ligado, setLigado] = useState(compartilhandoInicial);
  const [erro, setErro] = useState<string | null>(null);
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState<string | null>(
    atualizadoEmInicial
  );
  const [pending, startTransition] = useTransition();
  const watchIdRef = useRef<number | null>(null);
  const ultimoEnvioRef = useRef<number>(0);

  function pararDeObservar() {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }

  function iniciarObservacao() {
    if (!("geolocation" in navigator)) {
      setErro("Geolocalização não é suportada neste navegador.");
      setLigado(false);
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (posicao) => {
        setErro(null);
        const agora = Date.now();
        if (agora - ultimoEnvioRef.current < INTERVALO_MINIMO_ENVIO_MS) {
          return;
        }
        ultimoEnvioRef.current = agora;

        startTransition(async () => {
          const resultado = await atualizarMinhaLocalizacao(
            posicao.coords.latitude,
            posicao.coords.longitude,
            posicao.coords.accuracy
          );
          if (resultado.sucesso) {
            setUltimaAtualizacao(new Date().toISOString());
          }
        });
      },
      (erroGeo) => {
        // RN-MAPA-003: a permissão do sistema/navegador é necessária, mas
        // não substitui o consentimento dentro do app — aqui é o caminho
        // inverso: o consentimento no app já foi dado (toggle ligado), mas
        // falta a permissão do navegador.
        if (erroGeo.code === erroGeo.PERMISSION_DENIED) {
          setErro(
            "Permissão de localização negada. Habilite o acesso à localização para este site nas configurações do navegador."
          );
        } else {
          setErro("Não foi possível obter sua localização agora.");
        }
        setLigado(false);
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 }
    );
  }

  // Se a conta já estava compartilhando ao carregar a página (ex.: recarregou
  // a aba), retoma a captura automaticamente — o consentimento no app já foi
  // dado antes; só a permissão do navegador precisa continuar válida.
  useEffect(() => {
    if (compartilhandoInicial) {
      iniciarObservacao();
    }
    return () => pararDeObservar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function alternar() {
    setErro(null);
    if (ligado) {
      pararDeObservar();
      setLigado(false);
      setUltimaAtualizacao(null);
      startTransition(async () => {
        await pararCompartilhamento();
      });
    } else {
      setLigado(true);
      iniciarObservacao();
    }
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Minha localização</h2>
          <p className="text-sm text-muted-foreground">
            {ligado
              ? "Compartilhando com quem tem vínculo ativo com você."
              : "Você não está compartilhando sua localização agora."}
          </p>
          {ligado && ultimaAtualizacao && (
            <p className="text-xs text-muted-foreground mt-1">
              Última atualização: {formatarRelativo(ultimaAtualizacao)}
            </p>
          )}
          {erro && <p className="text-sm text-destructive mt-1">{erro}</p>}
        </div>

        <button
          type="button"
          onClick={alternar}
          disabled={pending}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
            ligado
              ? "bg-destructive/80 hover:bg-destructive text-white"
              : "bg-accent hover:bg-accent/90 text-white"
          }`}
        >
          {ligado ? (
            <MapPinOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <MapPin className="h-4 w-4" aria-hidden="true" />
          )}
          {ligado ? "Parar de compartilhar" : "Compartilhar minha localização"}
        </button>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Funciona enquanto esta página estiver aberta no navegador — não há
        garantia de rastreamento em segundo plano pelo navegador/PWA.
      </p>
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
