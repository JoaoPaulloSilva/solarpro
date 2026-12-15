import { NextResponse } from "next/server";
import db from "@/lib/db";
import { COOKIE_SESSAO, criarToken, opcoesCookie, verificarSenha } from "@/lib/auth";
import { erro, lerJson } from "@/lib/http";

export async function POST(req: Request) {
  const corpo = await lerJson(req);
  if (!corpo) return erro(400, "JSON inválido.");
  const email = String(corpo.email ?? "").trim().toLowerCase();
  const senha = String(corpo.senha ?? "");
  const user = db
    .prepare("SELECT id, nome, email, senha_hash FROM users WHERE email = ?")
    .get(email) as { id: number; nome: string; email: string; senha_hash: string } | undefined;
  if (!user || !verificarSenha(senha, user.senha_hash))
    return erro(401, "E-mail ou senha incorretos.");
  const res = NextResponse.json({ id: user.id, nome: user.nome, email: user.email });
  res.cookies.set(COOKIE_SESSAO, criarToken(user.id), opcoesCookie());
  return res;
}
