import { test } from "node:test";
import assert from "node:assert/strict";
import { dimensionar, validarEntrada } from "../lib/calc.ts";

const geladeira = [{ nome: "Geladeira", whDia: 1900, quantidade: 1 }];

test("geladeira 24h com chumbo: 4 baterias e 2 painéis (caso do vídeo)", () => {
  const r = dimensionar({ aparelhos: geladeira, tipoBateria: "chumbo", autonomiaDias: 1 });
  assert.equal(r.baterias, 4);
  assert.equal(r.paineis, 2);
  assert.equal(r.consumoWhDia, 1900);
});

test("geladeira 24h com lítio: 2 baterias", () => {
  const r = dimensionar({ aparelhos: geladeira, tipoBateria: "litio", autonomiaDias: 1 });
  assert.equal(r.baterias, 2);
});

test("autonomia de 2 dias dobra o banco de baterias", () => {
  const r = dimensionar({ aparelhos: geladeira, tipoBateria: "chumbo", autonomiaDias: 2 });
  assert.equal(r.baterias, 7);
});

test("quantidade multiplica o consumo", () => {
  const r = dimensionar({
    aparelhos: [{ nome: "Ventilador", whDia: 480, quantidade: 2 }],
    tipoBateria: "litio",
    autonomiaDias: 1,
  });
  assert.equal(r.consumoWhDia, 960);
});

test("validação rejeita entrada inválida", () => {
  assert.ok(validarEntrada({ aparelhos: [], tipoBateria: "chumbo", autonomiaDias: 1 }).length);
  assert.ok(
    validarEntrada({ aparelhos: geladeira, tipoBateria: "gel", autonomiaDias: 1 }).length
  );
  assert.ok(
    validarEntrada({ aparelhos: geladeira, tipoBateria: "chumbo", autonomiaDias: 99 }).length
  );
  assert.throws(() =>
    dimensionar({ aparelhos: [], tipoBateria: "chumbo", autonomiaDias: 1 })
  );
});
