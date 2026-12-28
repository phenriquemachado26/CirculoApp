import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export interface MobileClaims {
  contaId: number;
  googleSub: string;
  papel: "usuario" | "admin";
}

function secretKey(): Buffer {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET não configurado.");
  return Buffer.from(secret, "utf8");
}

export async function assinarTokenMobile(claims: MobileClaims): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const input = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
    ...claims, iss: "circuloapp", aud: "circuloapp-mobile", iat: now, exp: now + 30 * 24 * 60 * 60,
  })}`;
  return `${input}.${createHmac("sha256", secretKey()).update(input).digest("base64url")}`;
}

export async function obterSessaoMobile(request: Request): Promise<MobileClaims | null> {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ") || authorization.length > 8192) return null;
  try {
    const parts = authorization.slice(7).split(".");
    if (parts.length !== 3) return null;
    const [headerPart, payloadPart, signature] = parts;
    const header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8")) as { alg?: string };
    if (header.alg !== "HS256") return null;
    const input = `${headerPart}.${payloadPart}`;
    const expected = createHmac("sha256", secretKey()).update(input).digest();
    const actual = Buffer.from(signature, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8")) as Record<string, unknown>;
    if (payload.iss !== "circuloapp" || payload.aud !== "circuloapp-mobile" || typeof payload.exp !== "number" || payload.exp <= Date.now() / 1000) return null;
    if (
      typeof payload.contaId !== "number" ||
      typeof payload.googleSub !== "string" ||
      (payload.papel !== "usuario" && payload.papel !== "admin")
    ) return null;
    return {
      contaId: payload.contaId,
      googleSub: payload.googleSub,
      papel: payload.papel,
    };
  } catch {
    return null;
  }
}
