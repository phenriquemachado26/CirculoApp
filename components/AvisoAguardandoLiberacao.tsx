"use client";

import { Clock } from "lucide-react";
import Link from "next/link";

interface AvisoAguardandoLiberacaoProps {
  funcionalidade: string; // ex: "Mapa", "Pessoas vinculadas", "Meu perfil"
}

/**
 * Componente reutilizável para mostrar aviso de "aguardando liberação".
 * RN-PERM-005: Usuário sem uma permissão específica vê aviso claro,
 * com navegação preservada e opção de sair da conta.
 */
export default function AvisoAguardandoLiberacao({
  funcionalidade,
}: AvisoAguardandoLiberacaoProps) {
  return (
    <main className="flex flex-col min-h-screen">
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-2xl w-full">
          <div className="rounded-lg border border-yellow-200 bg-yellow-50 dark:bg-yellow-950 dark:border-yellow-800 p-8 text-center">
            <div className="flex justify-center mb-4">
              <div className="rounded-lg bg-yellow-100 dark:bg-yellow-900 p-4">
                <Clock className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
              </div>
            </div>
            <h2 className="text-2xl font-semibold mb-2 text-yellow-900 dark:text-yellow-100">
              Aguardando Liberação
            </h2>
            <p className="text-yellow-800 dark:text-yellow-200 mb-4">
              A funcionalidade <strong>{funcionalidade}</strong> ainda não foi
              liberada para sua conta.
            </p>
            <p className="text-sm text-yellow-700 dark:text-yellow-300 mb-6">
              Um administrador irá revisar sua solicitação e liberar o acesso em breve.
            </p>
            <div className="pt-4 border-t border-yellow-200 dark:border-yellow-800">
              <p className="text-sm text-yellow-700 dark:text-yellow-300 mb-4">
                Enquanto isso, você pode navegar pelas demais seções ou sair de sua conta.
              </p>
              <Link
                href="/"
                className="inline-block text-yellow-600 dark:text-yellow-400 hover:underline font-medium"
              >
                Voltar à página inicial
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
