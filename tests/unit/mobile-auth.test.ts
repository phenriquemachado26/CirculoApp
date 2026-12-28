import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { assinarTokenMobile, obterSessaoMobile } from "@/lib/auth/mobileSession";
import { validarGoogleIdToken } from "@/lib/auth/googleIdToken";

describe("sessão mobile", () => {
  beforeEach(() => { process.env.AUTH_SECRET = "test-secret-with-enough-entropy-for-signing"; });

  it("assina e valida uma sessão bearer", async () => {
    const token = await assinarTokenMobile({ contaId: 37, googleSub: "google-sub", papel: "usuario" });
    const request = new Request("https://example.test/api", { headers: { Authorization: `Bearer ${token}` } });
    await expect(obterSessaoMobile(request)).resolves.toEqual({ contaId: 37, googleSub: "google-sub", papel: "usuario" });
  });

  it("rejeita token ausente ou inválido", async () => {
    expect(await obterSessaoMobile(new Request("https://example.test/api"))).toBeNull();
    const request = new Request("https://example.test/api", { headers: { Authorization: "Bearer inválido" } });
    expect(await obterSessaoMobile(request)).toBeNull();
  });
});

describe("validação de identidade Google", () => {
  beforeEach(() => {
    process.env.AUTH_GOOGLE_ID = "web-client.apps.googleusercontent.com";
    delete process.env.AUTH_GOOGLE_ANDROID_ID;
  });

  it("aceita token verificado cuja audiência é o client id configurado", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      aud: process.env.AUTH_GOOGLE_ID, email_verified: "true", sub: "sub-1", email: "user@example.com",
    }), { status: 200 })));
    await expect(validarGoogleIdToken("google-id-token")).resolves.toEqual({ sub: "sub-1", email: "user@example.com", emailVerified: true });
  });

  it("rejeita email não verificado e audiência diferente", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ aud: process.env.AUTH_GOOGLE_ID, email_verified: "false", sub: "sub-1", email: "user@example.com" }), { status: 200 })));
    expect(await validarGoogleIdToken("token")).toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ aud: "other-client", email_verified: "true", sub: "sub-1", email: "user@example.com" }), { status: 200 })));
    expect(await validarGoogleIdToken("token")).toBeNull();
  });

  it("não faz consulta para token vazio ou excessivamente longo", async () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    expect(await validarGoogleIdToken("")).toBeNull();
    expect(await validarGoogleIdToken("x".repeat(8193))).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
