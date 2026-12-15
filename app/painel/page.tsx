"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Simulador from "@/components/Simulador";
import type { EntradaDimensionamento, ResultadoDimensionamento } from "@/lib/calc";

interface Simulacao {
  id: number;
  nome: string;
  entrada: EntradaDimensionamento;
  resultado: ResultadoDimensionamento;
  criadoEm: string;
}

export default function Painel() {
  const router = useRouter();
  const [usuario, setUsuario] = useState<{ nome: string } | null>(null);
  const [simulacoes, setSimulacoes] = useState<Simulacao[]>([]);
  const [detalhe, setDetalhe] = useState<Simulacao | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    const me = await fetch("/api/auth/me");
    if (!me.ok) {
      router.push("/login");
      return;
    }
    setUsuario(await me.json());
    const res = await fetch("/api/simulations");
    if (res.ok) setSimulacoes((await res.json()).simulacoes);
    setCarregando(false);
  }, [router]);

  useEffect(() => { carregar(); }, [carregar]);

  async function salvar(nome: string, entrada: EntradaDimensionamento) {
    const res = await fetch("/api/simulations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome, entrada }),
    });
    const dados = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(dados.erro ?? "Não foi possível salvar.");
    setMensagem(`Simulação "${dados.nome}" salva.`);
    await carregar();
  }

  async function excluir(id: number) {
    const res = await fetch(`/api/simulations/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (detalhe?.id === id) setDetalhe(null);
      setMensagem("Simulação excluída.");
      await carregar();
    }
  }

  async function sair() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (carregando) return <section className="cartao"><p>Carregando…</p></section>;

  return (
    <>
      <section className="hero">
        <h1>Olá, {usuario?.nome?.split(" ")[0]}! ☀️</h1>
        <p>Crie simulações, salve cenários e compare antes de comprar equipamento.</p>
      </section>

      <section className="cartao" style={{ marginBottom: 24 }}>
        <Simulador aoSalvar={salvar} />
        {mensagem ? <p className="ok" style={{ marginTop: 16 }}>{mensagem}</p> : null}
      </section>

      <section className="cartao">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2>Minhas simulações ({simulacoes.length})</h2>
          <button className="botao botao-neutro" onClick={sair}>Sair</button>
        </div>
        {simulacoes.length === 0 ? (
          <p className="detalhes">Nenhuma simulação salva ainda. Monte a primeira acima.</p>
        ) : (
          <div className="lista">
            {simulacoes.map((s) => (
              <div className="item" key={s.id}>
                <div>
                  <b>{s.nome}</b>
                  <small>
                    {" "}· {s.resultado.baterias} baterias · {s.resultado.paineis} painéis ·{" "}
                    {s.resultado.consumoWhDia.toLocaleString("pt-BR")} Wh/dia ·{" "}
                    {s.entrada.tipoBateria === "litio" ? "lítio" : "chumbo"} ·{" "}
                    {s.entrada.autonomiaDias} dia(s) de autonomia
                  </small>
                </div>
                <div className="acoes">
                  <button className="botao botao-neutro" onClick={() => setDetalhe(s)}>
                    Ver detalhe
                  </button>
                  <button className="botao botao-perigo" onClick={() => excluir(s.id)}>
                    Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {detalhe ? (
          <div style={{ marginTop: 24 }}>
            <h3>{detalhe.nome}</h3>
            <p className="detalhes">
              Aparelhos:{" "}
              {detalhe.entrada.aparelhos
                .map((a) => `${a.quantidade}× ${a.nome}`)
                .join(", ")}
              .<br />
              Resultado: <b>{detalhe.resultado.baterias} baterias 12V 100Ah</b> e{" "}
              <b>{detalhe.resultado.paineis} painéis de 450W</b> para{" "}
              {detalhe.resultado.consumoWhDia.toLocaleString("pt-BR")} Wh/dia, com{" "}
              {detalhe.entrada.autonomiaDias} dia(s) de autonomia e bateria de{" "}
              {detalhe.entrada.tipoBateria === "litio" ? "lítio" : "chumbo"}.
            </p>
          </div>
        ) : null}
      </section>
    </>
  );
}
