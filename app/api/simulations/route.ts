import { NextResponse } from "next/server";
import db from "@/lib/db";
import { usuarioAtualId } from "@/lib/auth";
import { dimensionar, validarEntrada, type EntradaDimensionamento } from "@/lib/calc";
import { erro, lerJson } from "@/lib/http";

interface Linha {
  id: number;
  nome: string;
  entrada_json: string;
  resultado_json: string;
  criado_em: string;
}

function formatar(l: Linha) {
  return {
    id: l.id,
    nome: l.nome,
    entrada: JSON.parse(l.entrada_json),
    resultado: JSON.parse(l.resultado_json),
    criadoEm: l.criado_em,
  };
}

export async function GET() {
  const userId = await usuarioAtualId();
  if (!userId) return erro(401, "Não autenticado.");
  const linhas = db
    .prepare(
      "SELECT id, nome, entrada_json, resultado_json, criado_em FROM simulations WHERE user_id = ? ORDER BY id DESC"
    )
    .all(userId) as unknown as Linha[];
  return NextResponse.json({ simulacoes: linhas.map(formatar) });
}

export async function POST(req: Request) {
  const userId = await usuarioAtualId();
  if (!userId) return erro(401, "Não autenticado.");
  const corpo = await lerJson(req);
  if (!corpo) return erro(400, "JSON inválido.");
  const nome = String(corpo.nome ?? "").trim() || "Simulação sem nome";
  if (nome.length > 80) return erro(422, "Nome da simulação muito longo.");
  const entrada = corpo.entrada as EntradaDimensionamento | undefined;
  if (!entrada) return erro(422, "Informe os dados da simulação.");
  const erros = validarEntrada(entrada);
  if (erros.length) return erro(422, erros.join(" "));
  const resultado = dimensionar(entrada);
  const info = db
    .prepare(
      "INSERT INTO simulations (user_id, nome, entrada_json, resultado_json) VALUES (?, ?, ?, ?)"
    )
    .run(userId, nome, JSON.stringify(entrada), JSON.stringify(resultado));
  const linha = db
    .prepare(
      "SELECT id, nome, entrada_json, resultado_json, criado_em FROM simulations WHERE id = ?"
    )
    .get(Number(info.lastInsertRowid)) as unknown as Linha;
  return NextResponse.json(formatar(linha), { status: 201 });
}
