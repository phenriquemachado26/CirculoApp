import "server-only";

export interface GoogleIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
}

export async function validarGoogleIdToken(idToken: string): Promise<GoogleIdentity | null> {
  if (!idToken || idToken.length > 8192) return null;
  try {
    const response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      { cache: "no-store", signal: AbortSignal.timeout(5000) }
    );
    if (!response.ok) return null;
    const data = await response.json();
    const audiences = [process.env.AUTH_GOOGLE_ID, process.env.AUTH_GOOGLE_ANDROID_ID]
      .filter((value): value is string => Boolean(value));
    if (!audiences.includes(data.aud) || data.email_verified !== "true") return null;
    if (typeof data.sub !== "string" || typeof data.email !== "string") return null;
    return { sub: data.sub, email: data.email, emailVerified: true };
  } catch {
    return null;
  }
}
