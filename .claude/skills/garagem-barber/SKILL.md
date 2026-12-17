---
name: garagem-barber
description: >
  Skill de contexto completo do projeto Garagem Barber: agente de IA para
  agendamento via WhatsApp com n8n + NocoDB + Evolution API + Google Gemini.
  Use ao trabalhar em qualquer parte do projeto — fluxo n8n, dashboard React,
  regras de negócio, NocoDB, lembretes, transcrição de áudio ou melhorias no
  agente. Contém arquitetura, regras de negócio, mapa dos 51 nós e tabelas.
---

# Garagem Barber — Contexto Completo do Projeto

## O que é este projeto

Agente de atendimento e agendamento automático via WhatsApp para a **Garagem Barber**, barbearia de **Danilo Cesar de Oliveira** em Presidente Venceslau - SP.

O agente se chama **Garber** e atua como recepcionista virtual: agenda, consulta, cancela e remarca horários, além de enviar lembretes automáticos.

## Stack

| Componente | Tecnologia |
|------------|------------|
| Automação | n8n |
| WhatsApp | Evolution API (instância: `garagembarber`) |
| Banco de dados | NocoDB |
| Memória de conversa | Redis |
| IA | Google Gemini (via `@n8n/n8n-nodes-langchain.lmChatGoogleGemini`) |
| Transcrição de áudio | Groq Whisper API (`whisper-large-v3-turbo`) |
| Dashboard | React 18 + TypeScript + Vite + Express |
| Infraestrutura | EasyPanel + Docker |

## Repositório

```
garagem-barber/
├── fluxos/Agendamento_NocodbGalber-3.json  ← fluxo n8n completo
├── dashboard/                               ← painel React/Vite
│   ├── src/App.tsx                          ← toda a UI
│   ├── server.ts                            ← backend Express
│   └── Dockerfile
└── docs/
    ├── arquitetura.md
    ├── fluxo-n8n.md
    └── dashboard.md
```

---

## Negócio — Dados Oficiais

**Endereço:** R. Saldanha da Gama, 111 - Vila Ribeiro, Pres. Venceslau - SP, CEP 19400-093
**Referência:** Próximo ao Banco Sicoob
**WhatsApp:** (18) 99791-4118
**Dashboard:** https://garagem.automatech.sbs

### Horário de Funcionamento
- **Terça a Sábado:** 09:00 às 19:00
- **Almoço:** Fechado das 12:00 às 13:00 (horários 11:00, 11:30, 12:00, 12:30 bloqueados)
- **Segunda e Domingo:** Fechado

### Serviços e Preços
| Serviço (valor exato no campo `servico`) | Valor | Duração |
|------------------------------------------|-------|---------|
| Corte Simples | R$ 38,00 | 30 min |
| Combo Corte+Barba | R$ 50,00 | 45 min |
| Barba Completa | R$ 25,00 | 20 min |
| Corte Infantil | R$ 25,00 | 30 min (até 12 anos) |
| Sobrancelha | R$ 15,00 | 10 min |

> ⚠️ O campo `servico` no NocoDB deve ser preenchido exatamente com um destes valores: `Corte Simples`, `Barba`, `Corte e Barba`, `Combo`, `Corte Infantil`, `Sobrancelha`.

**Pagamentos:** Dinheiro, PIX, Cartão de débito, Cartão de crédito

---

## NocoDB — Tabelas

**Workspace:** `wkwnowr9` | **Projeto:** `p8aoudx9wp3bwb7`

### Tabela: Agendamentos (`mny16imi1qxhvcc`)
| Campo | Tipo | Valores possíveis |
|-------|------|-------------------|
| `cliente_nome` | texto | Nome completo (title case) |
| `telefone` | texto | Número sem @s.whatsapp.net |
| `servico` | texto | Um dos 6 serviços acima |
| `dia_semana` | texto | Terça, Quarta, Quinta, Sexta, Sábado |
| `data` | texto | Formato `dd/MM/yyyy` |
| `hora` | texto | Formato `HH:mm` |
| `status` | texto | `Agendado` / `Realizado` / `Cancelado` |
| `lembrete_enviado` | texto | `Pendente` / `Enviando` / `Confirmado` |

### Tabela: Grade de Horários (`mxmhmb278lj5myc`)
Horários fixos disponíveis por dia da semana. O agente consulta aqui (`horarios_disponiveis`) para saber os slots possíveis antes de verificar os ocupados.

---

## Fluxo n8n — Agendamento_NocodbGalber

**51 nós** (47 funcionais + 4 sticky notes) organizados em 4 sub-fluxos:

### Sub-fluxo 1: Atendimento WhatsApp
```
Webhook → Ignorar Bot → normalizar → Buffer Redis (4s)
→ Code Juntar Mensagens → Filtrar Última → Limpar Lista
→ Buffer Digitando → dados → tipos_de_mensagens
  ├─ [texto]  → Mensagem_de_texto → audio/texto
  └─ [áudio]  → base64 → audio (MP3) → Groq Whisper → audio/texto
→ AgenteAI_Garber → Enviar texto
```

**Buffer Redis:** agrupa mensagens enviadas em rajada (janela de 4s) para não responder múltiplas vezes.
**"Digitando":** envia presença `composing` via Evolution API enquanto o agente processa.

### Sub-fluxo 2: Lembretes (a cada 5 min, Ter-Sáb 9h-19h)
Busca agendamentos com `status=Agendado`, horário entre +30min e +89min, `lembrete_enviado=Pendente`. Atualiza para `Enviando` → envia WhatsApp → atualiza para `Confirmado`.

### Sub-fluxo 3: Marcar Vencidos (a cada hora, Ter-Sáb 9h-18h)
Busca agendamentos com `status=Agendado` e horário já passado. Marca como `Realizado`.

### Sub-fluxo 4: Limpeza Noturna (03h todo dia)
Busca registros com datas antigas e deleta do NocoDB.

---

## AI Agent — Tools e Regras

### 7 Tools do AgenteAI_Garber
| Tool | O que faz |
|------|-----------|
| `horarios_disponiveis` | Grade fixa de horários por dia da semana |
| `verificar_ocupados` | Horários já reservados em uma data (formato `yyyy-MM-dd`) |
| `agendar` | Cria agendamento (nome, servico, data `yyyy-MM-dd`, hora `HH:mm`) |
| `consultar` | Busca agendamentos por nome do cliente |
| `cancelar_agendamento` | Muda `status` para `Cancelado` |
| `deletar_agendamento` | Deleta registro (exclusivo para remarcações) |
| `buscar_dados_criticos` | RAG com preços, endereço, horários, pagamento |

### Regras Críticas do Agente
1. **Sempre executar `horarios_disponiveis` + `verificar_ocupados` em sequência** antes de mostrar horários.
2. **Nunca pedir telefone** — vem fixo do webhook: `$('dados').item.json.telefone`.
3. **Sempre pedir Nome Completo** — nunca assumir identidade anterior.
4. **Em remarcação:** criar novo → deletar o cancelado (nunca ao contrário).
5. **Limite de 3 tentativas** sem concluir → encaminhar para o Danilo.
6. **Erro de ferramenta:** não tentar de novo, informar problema técnico e encerrar.
7. **Data sempre em `yyyy-MM-dd`** nas tools; exibição para o cliente em `dd/MM/yyyy`.

---

## Credenciais no n8n

| Credencial | ID | Uso |
|------------|----|-----|
| `Evolução_Global` | `jRM7tx0zy1LFPNXr` | Evolution API principal |
| `NocoDB_Geral` | `TgAbfD5eZLdE5zHI` | Todas as operações NocoDB |
| `resdis_memoria` | `23NnanXjei5oRXCx` | Redis (buffer + chat memory) |
| `Google Gemini flash` | `Xd0pucjKxCef2kqP` | LLM Gemini |
| `Bearer Auth account` | `BYhaeZIR1WLRGDhg` | Groq Whisper |
| `garagembarber` | `j4PPFnWgrGPAFKty` | Header Auth presença "digitando" |

---

## Como Ajudar com Este Projeto

### Ao modificar o fluxo n8n
- Sempre exportar o JSON atualizado para `fluxos/Agendamento_NocodbGalber-3.json`
- Versionar com sufixo `-v2.json`, `-v3.json` ao criar variações significativas
- Manter o `versionId` atualizado no JSON

### Ao modificar o sistema prompt do agente
- O sistema prompt está no nó `AgenteAI_Garber` → campo `systemMessage`
- Versão atual: **9.4 — NOCODB**
- Incrementar a versão ao fazer mudanças relevantes

### Ao modificar o dashboard
- Código principal em `dashboard/src/App.tsx`
- Backend (proxy NocoDB) em `dashboard/server.ts`
- Deploy via Docker no EasyPanel após push no GitHub

### Ao adicionar novos serviços
1. Atualizar `buscar_dados_criticos` (toolCode) com o novo serviço e preço
2. Atualizar a seção de serviços no sistema prompt do `AgenteAI_Garber`
3. Verificar se a grade de horários no NocoDB precisa de ajuste de duração

### Ao depurar problemas de agendamento
1. Verificar logs do n8n na execução com falha
2. Checar se a tabela de agendamentos (`mny16imi1qxhvcc`) tem os dados corretos
3. Verificar se o formato da data está em `dd/MM/yyyy` no NocoDB (exibição) e `yyyy-MM-dd` nas tools
