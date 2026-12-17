# 💈 Garagem Barber — Agente de IA para WhatsApp

Agente de atendimento e agendamento automático via WhatsApp para a **Garagem Barber**, barbearia do Danilo Cesar de Oliveira em Presidente Venceslau - SP.

## O que faz

- Atende clientes no WhatsApp (texto e áudio)
- Consulta horários disponíveis e agenda no NocoDB
- Envia lembretes automáticos 30 minutos antes do horário
- Painel de gestão em tempo real dos agendamentos

## Stack

| Componente | Tecnologia |
|------------|------------|
| Automação | n8n |
| WhatsApp | Evolution API |
| Banco de dados | NocoDB |
| Memória de conversa | Redis |
| IA | Google Gemini |
| Transcrição de áudio | Groq Whisper |
| Dashboard | React + TypeScript + Vite |
| Infraestrutura | EasyPanel |

## Estrutura do repositório

```
garagem-barber/
├── fluxos/          # Fluxos n8n exportados
├── dashboard/       # Painel de gestão (React/Vite)
└── docs/            # Documentação técnica
```

## Links

- Dashboard: https://garagem.automatech.sbs
- WhatsApp webhook: `POST /garagembarber`

## Contato

**Garagem Barber** · Danilo Cesar de Oliveira
R. Saldanha da Gama, 111 - Vila Ribeiro, Pres. Venceslau - SP · CEP 19400-093
📱 (18) 99791-4118
