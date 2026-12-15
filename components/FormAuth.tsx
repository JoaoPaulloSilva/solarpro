"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function FormAuth({ modo }: { modo: "login" | "cadastro" }) {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    const res = await fetch(`/api/auth/${modo === "cadastro" ? "register" : "login"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(modo === "cadastro" ? { nome, email, senha } : { email, senha }),
    });
    const dados = await res.json().catch(() => ({}));
    setEnviando(false);
    if (!res.ok) {
      setErro(dados.erro ?? "Algo deu errado. Tente de novo.");
      return;
    }
    router.push("/painel");
    router.refresh();
  }

  return (
    <section className="cartao" style={{ maxWidth: 460, margin: "32px auto" }}>
      <h2>{modo === "cadastro" ? "Criar conta" : "Entrar"}</h2>
      <form onSubmit={enviar}>
        {modo === "cadastro" ? (
          <div className="campo">
            <label htmlFor="nome">Nome</label>
            <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
          </div>
        ) : null}
        <div className="campo">
          <label htmlFor="email">E-mail</label>
          <input
            id="email" type="email" value={email}
            onChange={(e) => setEmail(e.target.value)} required
          />
        </div>
        <div className="campo">
          <label htmlFor="senha">Senha{modo === "cadastro" ? " (mínimo 8 caracteres)" : ""}</label>
          <input
            id="senha" type="password" value={senha}
            onChange={(e) => setSenha(e.target.value)} required minLength={8}
          />
        </div>
        {erro ? <p className="erro">{erro}</p> : null}
        <button className="botao" type="submit" disabled={enviando} style={{ width: "100%" }}>
          {enviando ? "Aguarde…" : modo === "cadastro" ? "Criar conta" : "Entrar"}
        </button>
      </form>
      <p className="detalhes">
        {modo === "cadastro" ? (
          <>Já tem conta? <a href="/login">Entrar</a></>
        ) : (
          <>Ainda não tem conta? <a href="/cadastro">Criar conta</a></>
        )}
      </p>
    </section>
  );
}
