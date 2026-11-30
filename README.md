# SkillBridge

Plataforma para criar projetos colaborativos por competências (SIR 2026/27).

## Estrutura
- `client/`: React + Vite
- `server/`: Express (API REST) + Socket.IO + MongoDB (Mongoose)

Monorepo com deploy único (o Express serve o `client/dist` em produção).

## Arrancar
1. `npm run install:all`
2. `cp server/.env.example server/.env` e preencher
3. `npm run dev`

## Fluxo de trabalho
`main` sempre funcional. Uma branch por funcionalidade (`feat/auth`, `feat/matching`...) e Pull Request para integrar.
