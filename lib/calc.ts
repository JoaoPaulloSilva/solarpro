// Lógica pura de dimensionamento solar off-grid (testável, sem dependências).
// Premissas alinhadas à Calculadora Solar Off-Grid e aos vídeos do canal
// Energia Solar na Prática:
// - bateria 12V 100Ah: chumbo entrega 50% utilizável, lítio 90%
// - perdas do inversor/sistema: 10% sobre o consumo
// - painel de referência: 450W, ~5h de sol bom/dia, 20% de perdas de geração

export type TipoBateria = "chumbo" | "litio";

export interface AparelhoEntrada {
  nome: string;
  whDia: number;
  quantidade: number;
}

export interface EntradaDimensionamento {
  aparelhos: AparelhoEntrada[];
  tipoBateria: TipoBateria;
  autonomiaDias: number;
  painelW?: number;
  horasSol?: number;
}

export interface ResultadoDimensionamento {
  consumoWhDia: number;
  energiaNecessariaWh: number;
  baterias: number;
  paineis: number;
  whUtilPorBateria: number;
  capacidadeBancoWh: number;
  geracaoEstimadaWhDia: number;
}

export const APARELHOS_CATALOGO = [
  { nome: "Geladeira", whDia: 1900, nota: "~56 kWh/mês, ligada 24h" },
  { nome: 'TV LED 43" (4h)', whDia: 320, nota: "80W × 4h" },
  { nome: "Iluminação LED (5 lâmpadas, 5h)", whDia: 225, nota: "9W × 5 × 5h" },
  { nome: "Roteador + modem (24h)", whDia: 240, nota: "10W × 24h" },
  { nome: "Ventilador (8h)", whDia: 480, nota: "60W × 8h" },
  { nome: "Máquina de lavar (1 ciclo)", whDia: 500, nota: "estimativa por ciclo" },
  { nome: "Notebook (8h)", whDia: 400, nota: "50W × 8h" },
  { nome: "Ar-condicionado 9.000 BTU (8h)", whDia: 6400, nota: "800W × 8h" },
  { nome: "Freezer horizontal", whDia: 1500, nota: "~45 kWh/mês, ligado 24h" },
  { nome: "Bomba d'água (1h)", whDia: 750, nota: "750W × 1h" },
] as const;

export function validarEntrada(e: EntradaDimensionamento): string[] {
  const erros: string[] = [];
  if (!Array.isArray(e.aparelhos) || e.aparelhos.length === 0)
    erros.push("Selecione ao menos um aparelho.");
  for (const a of e.aparelhos ?? []) {
    if (!a.nome || typeof a.nome !== "string" || a.nome.length > 80)
      erros.push("Aparelho com nome inválido.");
    if (!(a.whDia > 0) || a.whDia > 100_000)
      erros.push(`Consumo inválido para ${a.nome ?? "aparelho"}.`);
    if (!Number.isInteger(a.quantidade) || a.quantidade < 1 || a.quantidade > 100)
      erros.push(`Quantidade inválida para ${a.nome ?? "aparelho"}.`);
  }
  if (e.tipoBateria !== "chumbo" && e.tipoBateria !== "litio")
    erros.push("Tipo de bateria deve ser 'chumbo' ou 'litio'.");
  if (!Number.isInteger(e.autonomiaDias) || e.autonomiaDias < 1 || e.autonomiaDias > 7)
    erros.push("Autonomia deve ser de 1 a 7 dias.");
  if (e.painelW !== undefined && (!(e.painelW >= 50) || e.painelW > 1000))
    erros.push("Potência do painel deve ser de 50W a 1000W.");
  if (e.horasSol !== undefined && (!(e.horasSol >= 1) || e.horasSol > 12))
    erros.push("Horas de sol devem ser de 1 a 12.");
  return erros;
}

export function dimensionar(e: EntradaDimensionamento): ResultadoDimensionamento {
  const erros = validarEntrada(e);
  if (erros.length) throw new Error(erros.join(" "));
  const painelW = e.painelW ?? 450;
  const horasSol = e.horasSol ?? 5;
  const consumoWhDia = e.aparelhos.reduce((s, a) => s + a.whDia * a.quantidade, 0);
  const utilizavel = e.tipoBateria === "litio" ? 0.9 : 0.5;
  const whUtilPorBateria = 12 * 100 * utilizavel;
  const energiaNecessariaWh = consumoWhDia * e.autonomiaDias * 1.1;
  const baterias = Math.ceil(energiaNecessariaWh / whUtilPorBateria);
  const whPainelDia = painelW * horasSol * 0.8;
  const paineis = Math.max(1, Math.ceil(consumoWhDia / whPainelDia));
  return {
    consumoWhDia,
    energiaNecessariaWh: Math.round(energiaNecessariaWh),
    baterias,
    paineis,
    whUtilPorBateria,
    capacidadeBancoWh: baterias * 1200,
    geracaoEstimadaWhDia: Math.round(paineis * whPainelDia),
  };
}
