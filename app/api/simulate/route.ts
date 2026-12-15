import { NextResponse } from "next/server";
import { dimensionar, validarEntrada, type EntradaDimensionamento } from "@/lib/calc";
import { erro, lerJson } from "@/lib/http";

// Simulação pública, sem login e sem salvar.
export async function POST(req: Request) {
  const corpo = await lerJson(req);
  if (!corpo) return erro(400, "JSON inválido.");
  const entrada = corpo as unknown as EntradaDimensionamento;
  const erros = validarEntrada(entrada);
  if (erros.length) return erro(422, erros.join(" "));
  return NextResponse.json({ resultado: dimensionar(entrada) });
}
