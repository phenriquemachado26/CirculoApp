"use client";

import { useState, useTransition } from "react";
import { UserPlus } from "lucide-react";
import { enviarConvite } from "@/lib/actions/vinculos";

export default function ConviteForm() {
  const [email, setEmail] = useState("");
  const [mensagem, setMensagem] = useState<{ texto: string; erro: boolean } | null>(
    null
  );
  const [pending, startTransition] = useTransition();

  function enviar() {
    setMensagem(null);
    startTransition(async () => {
      const resultado = await enviarConvite(email);
      setMensagem({ texto: resultado.mensagem, erro: !resultado.sucesso });
      if (resultado.sucesso) {
        setEmail("");
      }
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        enviar();
      }}
      className="flex flex-col gap-3 sm:flex-row sm:items-start"
    >
      <div className="flex-1">
        <label htmlFor="convite-email" className="sr-only">
          Email da pessoa a convidar
        </label>
        <input
          id="convite-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@exemplo.com"
          required
          className="w-full rounded-lg border border-input bg-background px-4 py-2 outline-none focus-visible:outline-2 focus-visible:outline-accent"
        />
        {mensagem && (
          <p
            className={`mt-1 text-sm ${mensagem.erro ? "text-destructive" : "text-accent"}`}
          >
            {mensagem.texto}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-6 py-2 font-semibold text-white transition-colors hover:bg-accent/90 disabled:opacity-60"
      >
        <UserPlus className="h-4 w-4" aria-hidden="true" />
        {pending ? "Enviando..." : "Convidar"}
      </button>
    </form>
  );
}
