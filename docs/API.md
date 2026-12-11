# API do SkillBridge

Todas as rotas começam por `/api` e trocam JSON. As que dizem **login** exigem o cabeçalho
`Authorization: Bearer <token>`, com o token devolvido pelo login.

## Erros

| Código | Quando | Corpo |
| --- | --- | --- |
| 400 | dados inválidos (validação com Zod) | `{ error, details: [{ field, message }] }` |
| 401 | sem token, token inválido ou sessão terminada | `{ error }` |
| 403 | sem permissão (ex.: não é o dono) ou email por confirmar | `{ error, code? }` |
| 404 | recurso não existe | `{ error }` |
| 409 | conflito (ex.: email já registado, projeto cheio) | `{ error }` |
| 429 | demasiados pedidos (rate limit) | `{ error, retryAfterSeconds }` |
| 500 | erro inesperado | `{ error: 'Internal server error' }` |

## Estado

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/health` | Responde `{ status: 'ok' }` se o servidor estiver a correr |

## Autenticação — `/api/auth`

Todas as rotas, exceto `/me`, têm rate limit.

| Método | Rota | Login | Corpo | Resposta |
| --- | --- | --- | --- | --- |
| POST | `/register` | não | `name`, `email`, `password` (8–128), `course?`, `bio?` | 201 `{ message, email }` e envia o email de confirmação |
| POST | `/login` | não | `email`, `password`, `rememberMe?` | `{ user, token }`; 403 com `code: 'EMAIL_NOT_VERIFIED'` se o email não estiver confirmado |
| POST | `/verify-email` | não | `token` | `{ message }` e ativa a conta |
| POST | `/resend-verification` | não | `email` | `{ message }` (igual exista ou não a conta) |
| POST | `/forgot-password` | não | `email` | `{ message }` (igual exista ou não a conta) |
| POST | `/reset-password/check` | não | `token` | `{ valid: true }` se o link ainda servir |
| POST | `/reset-password` | não | `token`, `password` | `{ message }`; termina as sessões abertas |
| GET | `/me` | sim | — | `{ user }` |

Com `rememberMe` a sessão dura `JWT_REMEMBER_EXPIRES_IN` (30 dias); sem ele dura `JWT_EXPIRES_IN` (1 dia).

## Utilizadores — `/api/users` (login)

| Método | Rota | Parâmetros | Resposta |
| --- | --- | --- | --- |
| GET | `/` | query `search?` (nome ou competência), `skill?` (uma ou várias) | `{ users }` |
| GET | `/:id` | — | `{ user }` |
| PATCH | `/me` | corpo com pelo menos um de: `name`, `course`, `bio`, `skills`, `availability` | `{ user }` |

- `skills`: até 30, `[{ name, level }]` com `level` de 1 a 3, sem nomes repetidos.
- `availability`: `[{ day, period }]`, `day` em `mon`…`fri` e `period` em `morning` ou `afternoon`.

## Projetos — `/api/projects` (login)

| Método | Rota | Parâmetros | Resposta |
| --- | --- | --- | --- |
| GET | `/` | query `status?` (`open`/`closed`), `skill?`, `search?` (título e descrição) | `{ projects }`, cada um com `compatibility` |
| POST | `/` | corpo `title`, `description`, `requiredSkills?`, `maxMembers?` (2–20), `joinPolicy?` | 201 `{ project }`; o criador fica dono e membro |
| GET | `/:id` | — | `{ project }` |
| PATCH | `/:id` | os mesmos campos do POST e `status`, todos opcionais | `{ project }` (só o dono) |
| DELETE | `/:id` | — | 204 (só o dono); apaga também os convites |

`joinPolicy`:
- `owner_only` — só o dono convida e ninguém pode pedir para entrar;
- `members` — os membros convidam e os utilizadores pedem para entrar; o dono aprova tudo.

## Sugestões — `/api/matching` (login)

| Método | Rota | Parâmetros | Resposta |
| --- | --- | --- | --- |
| GET | `/suggestions` | query `page?` (1), `limit?` (20, máx. 100) | `{ suggestions: [{ project, compatibility }], pagination: { page, limit, total, pages } }` |

Só sugere projetos abertos, com vagas, de que o utilizador não é membro e sem convites pendentes para ele.
Estão ordenados pela compatibilidade (competências e disponibilidade).

## Convites e pedidos — `/api/invitations` (login)

| Método | Rota | Corpo | Resposta |
| --- | --- | --- | --- |
| GET | `/` | — | `{ received, pendingApproval }` |
| POST | `/` | `projectId`, `userId` | 201 `{ invitation }` — convite feito por um membro ou pelo dono |
| POST | `/requests` | `projectId` | 201 `{ invitation }` — pedido para entrar (só em projetos `members`) |
| POST | `/:id/accept` | — | `{ invitation }` |
| POST | `/:id/decline` | — | `{ invitation }` |

Estados de um convite (`status`):
- `pending_owner` — à espera do dono (pedidos e convites feitos por membros);
- `pending_user` — à espera do convidado (convites do dono, ou já aprovados);
- `accepted` / `declined` — decidido.

`received` são os convites à espera do próprio utilizador; `pendingApproval` são os que esperam por ele como dono.
Projetos fechados ou cheios recusam convites e pedidos (409).

## Notificações — `/api/notifications` (login)

| Método | Rota | Resposta |
| --- | --- | --- |
| GET | `/` | `{ notifications }` (as 50 mais recentes) |
| GET | `/unread-count` | `{ count }` |
| PATCH | `/:id/read` | `{ notification }` |

Tipos: `invitation_received`, `approval_needed`, `invitation_accepted`, `invitation_declined`.

## Chat de um projeto

### Histórico — `/api/projects/:projectId/messages` (login)

| Método | Rota | Resposta |
| --- | --- | --- |
| GET | `/` | `{ messages }` (as 100 mais recentes, da mais antiga para a mais recente; só membros) |

### Tempo real (Socket.IO)

A ligação envia o token em `auth: { token }`; sem token válido é recusada.

| Sentido | Evento | Dados |
| --- | --- | --- |
| cliente → servidor | `chat:join` | `{ projectId }` (só membros) |
| cliente → servidor | `chat:leave` | `{ projectId }` |
| cliente → servidor | `message:send` | `{ projectId, text }` (1–2000 caracteres) |
| servidor → cliente | `chat:joined` | `{ projectId }` |
| servidor → cliente | `message:new` | a mensagem gravada (`type` é `user` ou `system`) |
| servidor → cliente | `chat:error` | `{ error }` |

As mensagens `system` são automáticas, por exemplo quando alguém entra no projeto.
