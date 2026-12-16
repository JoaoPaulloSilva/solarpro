# ☀️ SolarPro — Dimensionamento Solar Off-Grid

[![CI](https://github.com/JoaoPaulloSilva/solarpro/actions/workflows/ci.yml/badge.svg)](https://github.com/JoaoPaulloSilva/solarpro/actions/workflows/ci.yml)

Aplicação web full stack que responde a pergunta de quem monta sistema solar
off-grid: **quantas baterias e quantos painéis eu preciso para manter minha
casa ligada sem energia da rua?**

O usuário marca os aparelhos (geladeira, TV, iluminação, ar-condicionado…),
escolhe o tipo de bateria (chumbo ou lítio) e os dias de autonomia, e o
SolarPro calcula na hora o banco de baterias 12V 100Ah e os painéis de 450W
necessários. Com conta, ele salva simulações, compara cenários e mantém um
histórico.

É a evolução da [Calculadora Solar Off-Grid](https://github.com/JoaoPaulloSilva/calculadora-solar-offgrid),
nascida de um problema real do canal
[Energia Solar na Prática](https://www.youtube.com/@jhon2274): a conta que o
público pedia nos comentários virou produto.


## Funcionalidades

- **Simulação rápida pública**, sem login, com resultado em tempo real
- **Cadastro e login** com senha protegida por hash (scrypt) e sessão em
  cookie `httpOnly` com token JWT assinado (HS256)
- **Salvar simulações** com nome, **histórico**, **detalhe** e **exclusão**
- Catálogo de aparelhos com consumo estimado em Wh/dia e quantidade
- Bateria de **chumbo (50% utilizável)** ou **lítio (90% utilizável)** e
  autonomia de 1 a 7 dias
- **API REST** com validação de entrada e erros padronizados
- Interface responsiva em português brasileiro, tema solar

## Stack

| Camada | Tecnologia |
| --- | --- |
| Frontend + backend | Next.js (App Router) + React + TypeScript |
| Banco de dados | SQLite via `node:sqlite` (nativo do Node 22+, sem dependência) |
| Autenticação | scrypt (hash de senha) + JWT HS256 em cookie `httpOnly` |
| Testes | `node:test` (unitários do cálculo + integração da API) |
| CI | GitHub Actions (build + testes a cada push/PR) |

## Arquitetura

```
app/
  page.tsx               # simulação rápida pública
  login/ cadastro/       # autenticação
  painel/                # área logada: criar, histórico, detalhe, excluir
  api/
    auth/                # register, login, logout, me
    simulate/            # cálculo público, sem salvar
    simulations/         # CRUD das simulações do usuário
components/
  Simulador.tsx          # formulário + resultado (reutilizado nas duas telas)
  FormAuth.tsx
lib/
  calc.ts                # lógica pura de dimensionamento (testável)
  db.ts                  # SQLite: users e simulations
  auth.ts                # hash de senha, JWT, cookie de sessão
  http.ts                # helpers de erro/JSON
tests/
  calc.test.mjs          # regras do cálculo
  api.test.mjs           # fluxo completo contra o servidor real
```

## Como rodar

Pré-requisito: Node.js 22 ou mais novo.

```bash
npm install
npm run build
npm start
# abra http://localhost:3000
```

Para desenvolvimento, com recarregamento automático:

```bash
npm run dev
```

Variáveis de ambiente (veja `.env.example`): `JWT_SECRET` (obrigatória em
produção) e `DATABASE_PATH` (opcional; padrão `data/solarpro.db`).

## Como testar

```bash
npm run build
npm test
```

Os testes cobrem a lógica de cálculo (incluindo o caso clássico: geladeira
24h = 4 baterias de chumbo ou 2 de lítio e 2 painéis) e o fluxo completo da
API contra o servidor real: cadastro, e-mail duplicado, login, salvar,
listar, detalhe e excluir simulação.

## API REST

Todas as respostas são JSON. Erros seguem o formato `{ "erro": "mensagem" }`
com status 400/401/404/409/422 conforme o caso.

| Método | Rota | Descrição | Auth |
| --- | --- | --- | --- |
| POST | `/api/simulate` | Calcula sem salvar | — |
| POST | `/api/auth/register` | Cria conta e inicia sessão | — |
| POST | `/api/auth/login` | Inicia sessão | — |
| POST | `/api/auth/logout` | Encerra a sessão | — |
| GET | `/api/auth/me` | Usuário da sessão | cookie |
| GET | `/api/simulations` | Lista as simulações do usuário | cookie |
| POST | `/api/simulations` | Salva uma simulação | cookie |
| GET | `/api/simulations/:id` | Detalhe de uma simulação | cookie |
| DELETE | `/api/simulations/:id` | Exclui uma simulação | cookie |

Exemplo — simulação pública:

```bash
curl -X POST http://localhost:3000/api/simulate \
  -H "Content-Type: application/json" \
  -d '{
    "aparelhos": [{ "nome": "Geladeira", "whDia": 1900, "quantidade": 1 }],
    "tipoBateria": "chumbo",
    "autonomiaDias": 1
  }'
```

```json
{
  "resultado": {
    "consumoWhDia": 1900,
    "energiaNecessariaWh": 2090,
    "baterias": 4,
    "paineis": 2,
    "whUtilPorBateria": 600,
    "capacidadeBancoWh": 4800,
    "geracaoEstimadaWhDia": 3600
  }
}
```

## Decisões técnicas

- **Lógica de cálculo pura e separada** (`lib/calc.ts`), sem dependência de
  framework: a mesma função roda no navegador (resultado em tempo real), na
  API (fonte da verdade ao salvar) e nos testes unitários.
- **SQLite nativo do Node** (`node:sqlite`): zero dependências de banco,
  arquivo único, suficiente para o estágio do produto; a camada `lib/db.ts`
  isola o acesso para uma futura troca por PostgreSQL.
- **Sem biblioteca de autenticação**: hash scrypt com salt, comparação em
  tempo constante e JWT HS256 assinado com HMAC — poucas linhas, auditáveis,
  e o token vive em cookie `httpOnly` (não acessível via JavaScript).
- **Premissas explícitas do cálculo**: chumbo entrega 50% da carga, lítio
  90%; 10% de perdas do inversor; painel de 450W gerando ~5h de sol bom com
  20% de perdas. São as mesmas contas ensinadas no canal.
- **Validação no servidor** de toda entrada (faixas, tipos e tamanhos),
  mesmo com a interface já restringindo os valores.

## Próximos passos

- [ ] Publicar com domínio próprio e divulgar no canal para usuários reais
- [ ] Estimativa de custo do kit (baterias, painéis, controlador, inversor)
- [ ] Compartilhar simulação por link público
- [ ] Dimensionamento por região (horas de sol por cidade)
- [ ] Exportar relatório em PDF

## Autor

João Paulo Moreira — [GitHub](https://github.com/JoaoPaulloSilva) ·
[LinkedIn](https://www.linkedin.com/in/joao-paulo-moreira)

> Ferramenta educacional. Instalação elétrica é trabalho para profissional
> qualificado.
