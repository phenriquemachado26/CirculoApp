"use server";

import { signOut } from "@/auth";

/**
 * Server Action de logout, extraída em módulo próprio porque `Header` é um
 * Client Component (usa `usePathname`) e não pode declarar uma closure
 * `"use server"` inline no próprio corpo.
 */
export async function sairAction() {
  await signOut();
}
