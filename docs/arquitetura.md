# Arquitetura do Sistema

## Visão Geral

```
Cliente WhatsApp
      │
      ▼
Evolution API ──► Webhook n8n (POST /garagembarber)
                        │
                   Buffer Redis (4s)
                        │
                   AI Agent (Gemini)
                   ├── NocoDB Tools
                   ├── RAG dados críticos
                   └── Redis Chat Memory
                        │
                   Evolution API ──► Resposta WhatsApp
```

## Fluxos no n8n

### 1. Atendimento WhatsApp
Entrada via webhook, buffer de 4 segundos para agrupar mensagens rápidas, roteamento por tipo (texto ou áudio), processamento pelo AI Agent, envio da resposta.

**Suporte a áudio:** Evolution API busca o arquivo → converte para MP3 → Groq Whisper transcreve → AI Agent processa como texto.

### 2. Lembrete de Agendamento
Roda a cada 5 minutos (Ter–Sáb, 9h–19h). Busca agendamentos com status `Agendado` e horário entre 30–89 min à frente com `lembrete_enviado = Pendente`. Envia mensagem personalizada e marca como `Confirmado`.

### 3. Marcar Agendados Vencidos
Roda a cada hora (Ter–Sáb, 9h–18h). Busca agendamentos com status `Agendado` e horário já passado. Marca como `Realizado`.

### 4. Limpeza Noturna
Roda todo dia às 03h. Busca registros com datas antigas e deleta do NocoDB.

## AI Agent — Ferramentas

| Ferramenta | Tabela NocoDB | O que faz |
|------------|--------------|-----------|
| `horarios_disponiveis` | grade de horários | Busca horários por dia da semana |
| `verificar_ocupados` | agendamentos | Verifica quais horários já têm reserva |
| `agendar` | agendamentos | Cria novo agendamento |
| `consultar` | agendamentos | Busca agendamentos por nome do cliente |
| `cancelar_agendamento` | agendamentos | Muda status para Cancelado |
| `deletar_agendamento` | agendamentos | Deleta registro (só em remarcações) |
| `buscar_dados_criticos` | — (código) | Retorna preços, endereço, horários, pagamento |

## NocoDB — Tabelas

### Agendamentos (`mny16imi1qxhvcc`)
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `cliente_nome` | texto | Nome completo |
| `telefone` | texto | Número sem @s.whatsapp.net |
| `servico` | texto | Um dos 6 serviços padrão |
| `dia_semana` | texto | Ex: Terça, Quarta |
| `data` | data | Formato dd/MM/yyyy |
| `hora` | texto | Formato HH:mm |
| `status` | texto | Agendado / Realizado / Cancelado |
| `lembrete_enviado` | texto | Pendente / Enviando / Confirmado |

### Grade de Horários (`mxmhmb278lj5myc`)
Horários fixos por dia da semana. O agente consulta aqui para saber quais slots existem.

## Serviços e Preços

| Serviço | Valor | Duração |
|---------|-------|---------|
| Corte Simples | R$ 38,00 | 30 min |
| Combo Corte+Barba | R$ 50,00 | 45 min |
| Barba Completa | R$ 25,00 | 20 min |
| Corte Infantil | R$ 25,00 | 30 min (até 12 anos) |
| Sobrancelha | R$ 15,00 | 10 min |

## Horário de Funcionamento

- **Terça a Sábado:** 09:00 às 19:00
- **Almoço:** Fechado das 12:00 às 13:00
- **Segunda e Domingo:** Fechado

## Pagamentos

Dinheiro · PIX · Cartão de débito · Cartão de crédito
