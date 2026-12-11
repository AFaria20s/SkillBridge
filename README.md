# SkillBridge

Plataforma para criar projetos colaborativos por competências (SIR 2026/27).
Cada utilizador indica as suas competências e disponibilidade, cria ou procura projetos,
recebe sugestões compatíveis, entra por convite ou pedido e fala com a equipa no chat do projeto.

## Estrutura
- `client/`: React + Vite
- `server/`: Express (API REST) + Socket.IO + MongoDB (Mongoose)
  - `routes/` só liga as rotas aos controllers
  - `controllers/` valida os dados (Zod) e responde aos pedidos
  - `models/` esquemas do Mongoose
  - `services/` envio de emails e cálculo da compatibilidade
  - `sockets/` chat em tempo real
- `docs/API.md`: documentação da API e dos eventos do chat

Monorepo com deploy único (o Express serve o `client/dist` em produção).

## Requisitos
- Node.js 24 (ver `.nvmrc`)
- Uma base de dados MongoDB (ex.: MongoDB Atlas)

## Arrancar
1. `npm run install:all`
2. `cp server/.env.example server/.env` e preencher (`MONGODB_URI` e `JWT_SECRET` são obrigatórios)
3. `npm run dev`

O site abre em `http://localhost:5173` e o Vite reencaminha `/api` e `/socket.io` para o servidor na porta 5000.
Sem email configurado no `.env`, os emails (confirmação de conta e recuperação de senha) aparecem na consola do servidor.

## Scripts
| Comando | O que faz |
| --- | --- |
| `npm run dev` | servidor e cliente em modo de desenvolvimento |
| `npm test` | testes do servidor e do cliente |
| `npm run build` | gera o `client/dist` |
| `npm start` | arranca o servidor (produção) |

Os testes do servidor usam uma base de dados em memória (`mongodb-memory-server`), por isso não mexem nos dados reais.
O CI (GitHub Actions) corre o lint, o build e os testes em cada Pull Request para a `master`.

## Fluxo de trabalho
`master` sempre funcional. Uma issue por tarefa (há templates para tarefas e erros), uma branch por issue
(ex.: `58-entrar-num-projeto` ou `feat/seguranca`) e Pull Request para integrar, com aprovação de um colega e o CI a verde.
