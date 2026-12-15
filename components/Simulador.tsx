"use client";

import { useMemo, useState } from "react";
import {
  APARELHOS_CATALOGO,
  dimensionar,
  type EntradaDimensionamento,
  type TipoBateria,
} from "@/lib/calc";

interface Props {
  aoSalvar?: (nome: string, entrada: EntradaDimensionamento) => Promise<void>;
}

export default function Simulador({ aoSalvar }: Props) {
  const [selecionados, setSelecionados] = useState<Record<string, number>>({
    Geladeira: 1,
  });
  const [tipoBateria, setTipoBateria] = useState<TipoBateria>("chumbo");
  const [autonomiaDias, setAutonomiaDias] = useState(1);
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const entrada: EntradaDimensionamento = useMemo(
    () => ({
      aparelhos: APARELHOS_CATALOGO.filter((a) => selecionados[a.nome]).map((a) => ({
        nome: a.nome,
        whDia: a.whDia,
        quantidade: selecionados[a.nome],
      })),
      tipoBateria,
      autonomiaDias,
    }),
    [selecionados, tipoBateria, autonomiaDias]
  );

  const resultado = useMemo(() => {
    try {
      return dimensionar(entrada);
    } catch {
      return null;
    }
  }, [entrada]);

  function alternar(nomeAparelho: string, marcado: boolean) {
    setSelecionados((s) => {
      const novo = { ...s };
      if (marcado) novo[nomeAparelho] = novo[nomeAparelho] ?? 1;
      else delete novo[nomeAparelho];
      return novo;
    });
  }

  async function salvar() {
    if (!aoSalvar || !resultado) return;
    setErro("");
    setSalvando(true);
    try {
      await aoSalvar(nome.trim() || "Minha simulação", entrada);
      setNome("");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="grade">
      <section>
        <h2>1. O que você quer manter ligado?</h2>
        {APARELHOS_CATALOGO.map((a) => (
          <div className="aparelho" key={a.nome}>
            <label>
              <input
                type="checkbox"
                checked={Boolean(selecionados[a.nome])}
                onChange={(e) => alternar(a.nome, e.target.checked)}
              />
              <span>
                {a.nome}
                <small>{a.nota} · {a.whDia.toLocaleString("pt-BR")} Wh/dia</small>
              </span>
            </label>
            {selecionados[a.nome] ? (
              <input
                className="qtd"
                type="number"
                min={1}
                max={100}
                aria-label={`Quantidade de ${a.nome}`}
                value={selecionados[a.nome]}
                onChange={(e) =>
                  setSelecionados((s) => ({
                    ...s,
                    [a.nome]: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                  }))
                }
              />
            ) : null}
          </div>
        ))}
      </section>

      <section>
        <h2>2. Bateria e autonomia</h2>
        <div className="campo">
          <label htmlFor="bateria">Tipo de bateria (12V 100Ah)</label>
          <select
            id="bateria"
            value={tipoBateria}
            onChange={(e) => setTipoBateria(e.target.value as TipoBateria)}
          >
            <option value="chumbo">Chumbo comum (50% utilizável)</option>
            <option value="litio">Lítio (90% utilizável)</option>
          </select>
        </div>
        <div className="campo">
          <label htmlFor="autonomia">Dias de autonomia sem sol</label>
          <select
            id="autonomia"
            value={autonomiaDias}
            onChange={(e) => setAutonomiaDias(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <option key={d} value={d}>{d} {d === 1 ? "dia" : "dias"}</option>
            ))}
          </select>
        </div>

        {resultado ? (
          <>
            <div className="resultado">
              <div className="numero">
                <strong>{resultado.baterias}</strong>
                <span>baterias 12V 100Ah</span>
              </div>
              <div className="numero">
                <strong>{resultado.paineis}</strong>
                <span>painéis de 450W</span>
              </div>
            </div>
            <p className="detalhes">
              Consumo estimado: <b>{resultado.consumoWhDia.toLocaleString("pt-BR")} Wh/dia</b>.
              Banco de baterias: {(resultado.capacidadeBancoWh / 1000).toLocaleString("pt-BR")} kWh
              nominais. Geração estimada:{" "}
              {resultado.geracaoEstimadaWhDia.toLocaleString("pt-BR")} Wh/dia com ~5h de sol bom.
              Use inversor senoidal pura para geladeira e freezer.
            </p>
          </>
        ) : (
          <p className="erro">Selecione ao menos um aparelho para ver o resultado.</p>
        )}

        {aoSalvar ? (
          <>
            <div className="campo">
              <label htmlFor="nome-simulacao">Nome da simulação</label>
              <input
                id="nome-simulacao"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Casa da roça, geladeira 24h"
                maxLength={80}
              />
            </div>
            {erro ? <p className="erro">{erro}</p> : null}
            <button className="botao" onClick={salvar} disabled={!resultado || salvando}>
              {salvando ? "Salvando…" : "Salvar simulação"}
            </button>
          </>
        ) : (
          <p className="detalhes">
            Quer guardar suas simulações e comparar cenários?{" "}
            <a href="/cadastro">Crie uma conta grátis</a>.
          </p>
        )}
      </section>
    </div>
  );
}
