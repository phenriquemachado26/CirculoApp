"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { AVATARES } from "@/lib/perfil/avatares";
import { atualizarPerfil } from "@/lib/actions/perfil";

interface PerfilFormProps {
  valoresIniciais: {
    nomeExibicao: string | null;
    apelido: string | null;
    avatarSlug: string | null;
  };
  email: string;
}

export default function PerfilForm({ valoresIniciais, email }: PerfilFormProps) {
  const [nomeExibicao, setNomeExibicao] = useState(
    valoresIniciais.nomeExibicao ?? ""
  );
  const [apelido, setApelido] = useState(valoresIniciais.apelido ?? "");
  const [avatarSlug, setAvatarSlug] = useState(valoresIniciais.avatarSlug);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);
  const [pending, startTransition] = useTransition();

  function salvar() {
    setErros({});
    setErroGeral(null);
    setSucesso(false);

    startTransition(async () => {
      const resultado = await atualizarPerfil({
        nomeExibicao,
        apelido,
        avatarSlug: avatarSlug ?? undefined,
      });

      if (resultado.sucesso) {
        setSucesso(true);
      } else {
        setErros(resultado.erros ?? {});
        setErroGeral(resultado.erroGeral ?? null);
      }
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        salvar();
      }}
      className="space-y-8"
      noValidate
    >
      <div className="rounded-lg border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
        <p>
          Conta Google: <span className="font-medium text-foreground">{email}</span> — não
          é um campo editável.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="nomeExibicao" className="block font-medium mb-2">
            Nome de exibição
          </label>
          <input
            id="nomeExibicao"
            type="text"
            value={nomeExibicao}
            onChange={(e) => setNomeExibicao(e.target.value)}
            maxLength={100}
            placeholder="Opcional"
            aria-invalid={Boolean(erros.nomeExibicao)}
            aria-describedby={erros.nomeExibicao ? "nomeExibicao-erro" : undefined}
            className="w-full rounded-lg border border-input bg-background px-4 py-2 outline-none focus-visible:outline-2 focus-visible:outline-accent"
          />
          {erros.nomeExibicao && (
            <p id="nomeExibicao-erro" className="text-sm text-destructive mt-1">
              {erros.nomeExibicao}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="apelido" className="block font-medium mb-2">
            Apelido
          </label>
          <input
            id="apelido"
            type="text"
            value={apelido}
            onChange={(e) => setApelido(e.target.value)}
            maxLength={50}
            placeholder="Opcional"
            aria-invalid={Boolean(erros.apelido)}
            aria-describedby={erros.apelido ? "apelido-erro" : undefined}
            className="w-full rounded-lg border border-input bg-background px-4 py-2 outline-none focus-visible:outline-2 focus-visible:outline-accent"
          />
          {erros.apelido && (
            <p id="apelido-erro" className="text-sm text-destructive mt-1">
              {erros.apelido}
            </p>
          )}
        </div>
      </div>

      <div>
        <span className="block font-medium mb-2">Avatar (opcional)</span>
        <div
          role="radiogroup"
          aria-label="Escolher avatar"
          className="grid grid-cols-3 gap-3 sm:grid-cols-5"
        >
          {AVATARES.map(({ slug, rotulo, icone: Icone }) => {
            const selecionado = avatarSlug === slug;
            return (
              <button
                key={slug}
                type="button"
                role="radio"
                aria-checked={selecionado}
                aria-label={rotulo}
                title={rotulo}
                onClick={() => setAvatarSlug(selecionado ? null : slug)}
                className={`flex flex-col items-center justify-center gap-1 rounded-lg border p-3 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                  selecionado
                    ? "border-accent bg-accent/10"
                    : "border-border hover:bg-muted"
                }`}
              >
                <Icone
                  className={`h-6 w-6 ${selecionado ? "text-accent" : "text-muted-foreground"}`}
                  aria-hidden="true"
                />
                <span className="text-xs text-muted-foreground">{rotulo}</span>
              </button>
            );
          })}
        </div>
        {erros.avatarSlug && (
          <p className="text-sm text-destructive mt-1">{erros.avatarSlug}</p>
        )}
      </div>

      {erroGeral && <p className="text-sm text-destructive">{erroGeral}</p>}

      {sucesso && (
        <p className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Perfil salvo com sucesso.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center rounded-lg bg-accent text-white px-8 py-3 font-semibold hover:bg-accent/90 transition-colors disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}
