import { NextResponse } from "next/server";
import db from "@/lib/db";
import { usuarioAtualId } from "@/lib/auth";
import { erro } from "@/lib/http";

export async function GET() {
  const id = await usuarioAtualId();
  if (!id) return erro(401, "Não autenticado.");
  const user = db.prepare("SELECT id, nome, email FROM users WHERE id = ?").get(id);
  if (!user) return erro(401, "Não autenticado.");
  return NextResponse.json(user);
}
