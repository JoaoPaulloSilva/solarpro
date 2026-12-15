import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const SEGREDO = process.env.JWT_SECRET ?? "solarpro-dev-secret-troque-em-producao";
export const COOKIE_SESSAO = "solarpro_sessao";
const DURACAO_S = 60 * 60 * 24 * 7; // 7 dias

export function hashSenha(senha: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(senha, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verificarSenha(senha: string, armazenado: string): boolean {
  const [salt, hash] = armazenado.split(":");
  if (!salt || !hash) return false;
  const calculado = scryptSync(senha, salt, 64);
  const esperado = Buffer.from(hash, "hex");
  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
}

function b64url(buf: Buffer | string): string {
  return Buffer.from(buf).toString("base64url");
}

// JWT HS256 mínimo, sem dependência externa.
export function criarToken(userId: number): string {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + DURACAO_S })
  );
  const assinatura = createHmac("sha256", SEGREDO)
    .update(`${header}.${payload}`)
    .digest("base64url");
  return `${header}.${payload}.${assinatura}`;
}

export function verificarToken(token: string | undefined): number | null {
  if (!token) return null;
  const [header, payload, assinatura] = token.split(".");
  if (!header || !payload || !assinatura) return null;
  const esperada = createHmac("sha256", SEGREDO)
    .update(`${header}.${payload}`)
    .digest("base64url");
  const a = Buffer.from(assinatura);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const dados = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof dados.sub !== "number" || dados.exp < Date.now() / 1000) return null;
    return dados.sub;
  } catch {
    return null;
  }
}

export async function usuarioAtualId(): Promise<number | null> {
  const jar = await cookies();
  return verificarToken(jar.get(COOKIE_SESSAO)?.value);
}

export function opcoesCookie() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACAO_S,
  };
}
