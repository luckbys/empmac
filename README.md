# ForkliftOps MVP (SaaS de Locação de Empilhadeiras)

MVP web responsivo focado em:
- reduzir máquina parada,
- organizar manutenção preventiva/corretiva,
- controlar contratos,
- melhorar rastreabilidade de atendimento.

## Stack escolhida (MVP rápido)
- **Frontend:** HTML + CSS + JavaScript (SPA por hash route)
- **Persistência para demo:** `localStorage` com dados mockados
- **Backend sugerido para produção:** Supabase (Auth + Postgres + Storage + Realtime)
- **Arquitetura SaaS:** multiempresa por `company_id` em todas as entidades

## Como rodar
Como é um MVP sem build:
1. Abra `index.html` no navegador.
2. Faça login com qualquer usuário mockado (ex.: `admin@acme.com`).

## Perfis de acesso
- `admin`
- `operator`
- `technician`
- `client`

> No MVP atual, o controle de acesso é de interface (front-end). Em produção, aplicar RLS no banco e validação no backend.

## Módulos implementados
- Dashboard
- Gestão de frota (CRUD)
- Clientes (CRUD)
- Contratos (CRUD)
- Chamados / manutenção (CRUD)
- Preventivas (lista + alertas)
- Portal do cliente
- Alertas de contratos vencendo, revisões próximas e chamados críticos
- Histórico por máquina e por cliente (timeline simplificada)

## Fluxo principal entre telas
1. Login → Dashboard
2. Dashboard → Frota/Clientes/Contratos/Chamados
3. Detalhes de Frota e Clientes mostram histórico relacionado
4. Contratos impactam status da empilhadeira
5. Chamados críticos sobem no dashboard
6. Portal do cliente mostra apenas contratos/chamados vinculados ao cliente logado

## Estrutura de pastas
- `index.html`: shell da aplicação
- `styles.css`: layout responsivo SaaS
- `app.js`: rotas, estado, regras de negócio e CRUD
- `db/schema.sql`: esquema relacional inicial (produção)

## Evoluções após MVP
- RLS e autenticação real via Supabase
- Upload de OS/fotos de avaria
- Notificações por e-mail/WhatsApp
- Agenda visual com calendário
- Assinatura digital de contratos
- App mobile para técnico em campo
- Telemetria/hodômetro via IoT
