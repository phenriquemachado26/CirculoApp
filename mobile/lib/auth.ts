import Constants from "expo-constants";
import { requestApi, salvarToken, apagarToken } from "./api";
import { stopSharing } from "./location";
export async function entrarComGoogle(idToken: string) {
  const result = await requestApi<{ token: string }>("/api/mobile/auth", { method: "POST", body: JSON.stringify({ idToken }) });
  await salvarToken(result.token);
}
export async function sair() {
  try { await stopSharing(); } catch { /* Ainda assim interrompe a coleta local ao sair. */ }
  await apagarToken();
}
export function googleClientIds() {
  const extra = Constants.expoConfig?.extra;
  return { webClientId: extra?.googleWebClientId as string | undefined, androidClientId: extra?.googleAndroidClientId as string | undefined };
}
