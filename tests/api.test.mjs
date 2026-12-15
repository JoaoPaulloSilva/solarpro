import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PORTA = 3107;
const BASE = `http://localhost:${PORTA}`;
let servidor;
let cookie = "";

before(async () => {
  const dir = mkdtempSync(join(tmpdir(), "solarpro-test-"));
  servidor = spawn("npx", ["next", "start", "-p", String(PORTA)], {
    env: {
      ...process.env,
      DATABASE_PATH: join(dir, "teste.db"),
      JWT_SECRET: "segredo-de-teste",
    },
    stdio: "ignore",
  });
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BASE);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Servidor não subiu. Rode `npm run build` antes dos testes.");
});

after(() => servidor?.kill("SIGTERM"));

async function post(caminho, corpo, comCookie = false) {
  return fetch(`${BASE}${caminho}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(comCookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(corpo),
  });
}

const entrada = {
  aparelhos: [{ nome: "Geladeira", whDia: 1900, quantidade: 1 }],
  tipoBateria: "chumbo",
  autonomiaDias: 1,
};

test("simulação pública sem login", async () => {
  const r = await post("/api/simulate", entrada);
  assert.equal(r.status, 200);
  const dados = await r.json();
  assert.equal(dados.resultado.baterias, 4);
  assert.equal(dados.resultado.paineis, 2);
});

test("simulação pública rejeita entrada inválida", async () => {
  const r = await post("/api/simulate", { aparelhos: [], tipoBateria: "chumbo", autonomiaDias: 1 });
  assert.equal(r.status, 422);
});

test("rotas protegidas exigem login", async () => {
  const r = await fetch(`${BASE}/api/simulations`);
  assert.equal(r.status, 401);
});

test("cadastro, login, salvar, listar, detalhe e excluir", async () => {
  const email = `teste${Date.now()}@exemplo.com`;
  let r = await post("/api/auth/register", { nome: "Teste", email, senha: "senha-segura-123" });
  assert.equal(r.status, 201);
  cookie = r.headers.get("set-cookie").split(";")[0];

  r = await post("/api/auth/register", { nome: "Teste", email, senha: "senha-segura-123" });
  assert.equal(r.status, 409, "e-mail duplicado deve ser recusado");

  r = await post("/api/auth/login", { email, senha: "errada-123" });
  assert.equal(r.status, 401);

  r = await post("/api/auth/login", { email, senha: "senha-segura-123" });
  assert.equal(r.status, 200);
  cookie = r.headers.get("set-cookie").split(";")[0];

  r = await post("/api/simulations", { nome: "Geladeira 24h", entrada }, true);
  assert.equal(r.status, 201);
  const criada = await r.json();
  assert.equal(criada.resultado.baterias, 4);

  r = await fetch(`${BASE}/api/simulations`, { headers: { Cookie: cookie } });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).simulacoes.length, 1);

  r = await fetch(`${BASE}/api/simulations/${criada.id}`, { headers: { Cookie: cookie } });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).nome, "Geladeira 24h");

  r = await fetch(`${BASE}/api/simulations/${criada.id}`, {
    method: "DELETE",
    headers: { Cookie: cookie },
  });
  assert.equal(r.status, 200);

  r = await fetch(`${BASE}/api/simulations`, { headers: { Cookie: cookie } });
  assert.equal((await r.json()).simulacoes.length, 0);
});
