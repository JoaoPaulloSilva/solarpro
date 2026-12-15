import { NextResponse } from "next/server";
import db from "@/lib/db";
import { usuarioAtualId } from "@/lib/auth";
import { erro } from "@/lib/http";

async function buscarDoUsuario(idParam: string) {
  const userId = await usuarioAtualId();
  if (!userId) return { status: 401 as const };
  const id = Number(idParam);
  if (!Number.isInteger(id) || id < 1) return { status: 404 as const };
  const linha = db
    .prepare(
      "SELECT id, nome, entrada_json, resultado_json, criado_em FROM simulations WHERE id = ? AND user_id = ?"
    )
    .get(id, userId) as
    | { id: number; nome: string; entrada_json: string; resultado_json: string; criado_em: string }
    | undefined;
  if (!linha) return { status: 404 as const };
  return { status: 200 as const, linha, userId };
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const r = await buscarDoUsuario(id);
  if (r.status !== 200) return erro(r.status, r.status === 401 ? "Não autenticado." : "Simulação não encontrada.");
  return NextResponse.json({
    id: r.linha.id,
    nome: r.linha.nome,
    entrada: JSON.parse(r.linha.entrada_json),
    resultado: JSON.parse(r.linha.resultado_json),
    criadoEm: r.linha.criado_em,
  });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const r = await buscarDoUsuario(id);
  if (r.status !== 200) return erro(r.status, r.status === 401 ? "Não autenticado." : "Simulação não encontrada.");
  db.prepare("DELETE FROM simulations WHERE id = ? AND user_id = ?").run(r.linha.id, r.userId);
  return NextResponse.json({ ok: true });
}
