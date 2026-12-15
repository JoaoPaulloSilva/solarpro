import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "SolarPro — Dimensionamento Solar Off-Grid",
  description:
    "Descubra quantas baterias e painéis solares você precisa para manter sua casa ligada sem energia da rua.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="topo">
          <Link href="/" className="logo">☀️ Solar<span>Pro</span></Link>
          <nav>
            <Link href="/">Simulação rápida</Link>
            <Link href="/painel">Minhas simulações</Link>
            <Link href="/login" className="botao-claro">Entrar</Link>
            <Link href="/cadastro" className="botao">Criar conta</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>
          <p>SolarPro — ferramenta educacional de dimensionamento. Instalação elétrica é trabalho para profissional qualificado.</p>
        </footer>
      </body>
    </html>
  );
}
