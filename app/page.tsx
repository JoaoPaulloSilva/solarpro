import Simulador from "@/components/Simulador";

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>Quantas baterias pra manter sua casa ligada <em>sem energia da rua?</em></h1>
        <p>
          Marque os aparelhos, escolha a bateria e a autonomia. O SolarPro calcula
          na hora quantas baterias e painéis você precisa.
        </p>
      </section>
      <section className="cartao">
        <Simulador />
      </section>
    </>
  );
}
