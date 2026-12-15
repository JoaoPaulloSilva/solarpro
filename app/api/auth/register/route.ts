import { NextResponse } from "next/server";
import db from "@/lib/db";
import { COOKIE_SESSAO, criarToken, hashSenha, opcoesCookie } from "@/lib/auth";
import { erro, lerJson } from "@/lib/http";

export async function POST(req: Request) {
  const corpo = await lerJson(req);
  if (!corpo) return erro(400, "JSON inválido.");
  const nome = String(corpo.nome ?? "").trim();
  const email = String(corpo.email ?? "").trim().toLowerCase();
  const senha = String(corpo.senha ?? "");
  if (nome.length < 2 || nome.length > 80) return erro(422, "Informe seu nome.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return erro(422, "E-mail inválido.");
  if (senha.length < 8) return erro(422, "A senha precisa de ao menos 8 caracteres.");
  const existente = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existente) return erro(409, "Já existe uma conta com esse e-mail.");
  const info = db
    .prepare("INSERT INTO users (nome, email, senha_hash) VALUES (?, ?, ?)")
    .run(nome, email, hashSenha(senha));
  const id = Number(info.lastInsertRowid);
  const res = NextResponse.json({ id, nome, email }, { status: 201 });
  res.cookies.set(COOKIE_SESSAO, criarToken(id), opcoesCookie());
  return res;
}
