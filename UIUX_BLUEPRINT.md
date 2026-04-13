# UI/UX Blueprint — ForkliftOps (SaaS B2B Operacional)

## 1) Direção visual geral
- Linguagem visual premium, limpa e funcional (estética SaaS vertical).
- Prioridade de leitura: alertas > operação ativa > histórico.
- Forte contraste no conteúdo e fundo suave para reduzir fadiga.
- Uso consistente de badges e estados para acelerar tomada de decisão.

## 2) Melhorias de UX por tela
### Dashboard
- KPI cards com mensagens de contexto.
- Bloco de alertas prioritários separado.
- Cards de “chamados recentes” e “contratos próximos” para ação rápida.

### Frota
- Tabela com leitura rápida (código, cliente atual, status, horímetro, revisão).
- Detalhe em painéis: visão geral, contratos e manutenção.

### Chamados
- Status em etapas para comunicar progresso.
- Tempo em aberto e prioridade para orientar SLA.

### Contratos
- Formulário com blocos lógicos e campos essenciais.
- Destaque visual para contratos vencendo.

### Clientes
- “Painel da conta” com resumo + contratos + chamados.

### Portal do cliente
- Interface simplificada e autoexplicativa.
- Ações primárias: visualizar contratos/máquinas e abrir chamado.

## 3) Sugestão de layout
- Sidebar fixa com ícones e labels curtas.
- Topbar com busca global + notificações + usuário.
- Estrutura base de tela:
  1. Header da página (objetivo + ação primária)
  2. KPIs ou formulário
  3. Lista/tabela
  4. Painéis de detalhe

## 4) Componentes principais
- `PageHeader`
- `KpiCard`
- `Panel` (`panel-header` + `panel-body`)
- `DataTable`
- `StatusBadge`
- `Timeline`
- `EmptyState`
- `InlineForm`

## 5) Design system base
- Grid de 8px.
- Radius padrão: 10–12px.
- Sombras suaves para profundidade mínima.
- Tipografia: hierarquia curta (H1/H2/body/small).
- Paleta semântica:
  - disponível/ativo: verde
  - alugada/em andamento: azul
  - manutenção/crítico: vermelho
  - vencendo/médio: amarelo

## 6) Responsividade
- Desktop: layout em 2 colunas para densidade operacional.
- Tablet: empilhamento de painéis e manutenção de ações primárias visíveis.
- Tabelas com overflow horizontal preservando legibilidade.

## 7) Microinterações
- Hover sutil em linhas de tabela.
- Feedback de foco forte em inputs.
- Progressão visual de status dos chamados.
- Feedback imediato nas ações de cadastro/encerramento.

## 8) Recomendações premium
- Trocar `alert()` por toast/snackbar não bloqueante.
- Adicionar skeleton loading para listas.
- Incluir atalho de teclado para busca global.
- Evoluir ícones para biblioteca consistente (Lucide/Phosphor).
- Adicionar modo escuro corporativo para operação prolongada.
