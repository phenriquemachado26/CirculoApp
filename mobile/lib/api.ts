import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";

const API_URL = Constants.expoConfig?.extra?.apiUrl as string | undefined;
const TOKEN_KEY = "circuloapp.mobile.token";
export async function requestApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_URL) throw new Error("Endereço da API não configurado.");
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  const response = await fetch(`${API_URL}${path}`, { ...init, headers: {
    "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers,
  } });
  const result = await response.json();
  if (!response.ok) throw new Error(result.erro ?? "Não foi possível concluir a solicitação.");
  return result as T;
}
export async function salvarToken(token: string) { await SecureStore.setItemAsync(TOKEN_KEY, token, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK }); }
export async function apagarToken() { await SecureStore.deleteItemAsync(TOKEN_KEY); }
export async function temSessao() { return Boolean(await SecureStore.getItemAsync(TOKEN_KEY)); }
