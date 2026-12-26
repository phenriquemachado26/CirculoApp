"use server";

import { signOut } from "@/auth";

/**
 * Server Action de logout, extraída em módulo próprio porque `Header` é um
 * Client Component (usa `usePathname`) e não pode declarar uma closure
 * `"use server"` inline no próprio corpo.
 *
 * `redirectTo: "/"` é explícito porque, sem isso, o NextAuth volta para a
 * URL de onde o logout foi chamado — saindo de dentro de `/pessoas`, por
 * exemplo, o usuário via de novo `/pessoas`, agora como prompt de login
 * (RN-AUTH-008), em vez da tela principal de login (T-01).
 */
export async function sairAction() {
  await signOut({ redirectTo: "/" });
}
