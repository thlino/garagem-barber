# Fluxo n8n — Agendamento_NocodbGalber

## Resumo

- **Arquivo:** `fluxos/Agendamento_NocodbGalber-3.json`
- **Total de nós:** 51 (47 funcionais + 4 sticky notes)
- **Webhook:** `POST /garagembarber`
- **LLM:** Google Gemini
- **Versão do sistema prompt:** 9.4 — NOCODB

## Mapa de Nós por Categoria

### Entrada e Buffer (11 nós)
| Nó | Tipo | Função |
|----|------|--------|
| Webhook | webhook | Recebe mensagens da Evolution API |
| Ignorar Bot | code | Extrai remoteJid e timestamp |
| normalizar | code | Prepara chaves Redis |
| Buffer - Salvar Timestamp1 | redis | Salva timestamp com TTL 30s |
| Buffer - Add na Lista | redis | Empurra mensagem na lista |
| Wait | wait | Aguarda 4 segundos |
| Buffer - Ler Lista | redis | Lê todas mensagens acumuladas |
| Buffer - Ler Timestamp | redis | Lê timestamp atual |
| Code - Juntar Mensagens | code | Junta mensagens e verifica se é a última |
| Buffer - Filtrar Última1 | filter | Só processa a mensagem mais recente |
| Buffer - Limpar Lista | redis | Limpa a fila do Redis |

### Processamento da Mensagem (8 nós)
| Nó | Tipo | Função |
|----|------|--------|
| Buffer - Digitando | httpRequest | Envia presença "digitando" no WhatsApp |
| dados | set | Extrai 9 campos do webhook |
| tipos_de_mensagens | switch | Roteia texto ou áudio |
| Mensagem_ de _texto | set | Prepara texto para o agente |
| base64 | evolutionApi | Busca mídia do áudio |
| audio | convertToFile | Converte base64 para MP3 |
| transcrever_audio_texto | httpRequest | Groq Whisper transcreve o áudio |
| Recebe_Mensagem_de_audio | set | Formata transcrição |

### AI Agent e Saída (3 nós)
| Nó | Tipo | Função |
|----|------|--------|
| audio/texto | set | Unifica entrada texto/áudio |
| AgenteAI_Garber | agent | Gemini + 7 tools |
| Enviar texto | evolutionApi | Envia resposta no WhatsApp |

### Sub-componentes do Agente (3 nós)
| Nó | Tipo | Função |
|----|------|--------|
| Google Gemini Chat Model | lmChatGoogleGemini | LLM principal |
| Redis Chat Memory | memoryRedisChat | Histórico da conversa (TTL 24h, janela 4 msgs) |
| buscar_dados_criticos | toolCode | RAG hardcoded com dados da barbearia |

### Tools NocoDB (5 nós)
| Nó | Operação | Tabela |
|----|----------|--------|
| horarios_disponiveis | getAll | grade_horarios |
| agendar | create | agendamentos |
| consultar | getAll | agendamentos |
| cancelar_agendamento | update | agendamentos |
| verificar_ocupados | getAll | agendamentos |
| deletar_agendamento | delete | agendamentos |

### Lembrete (6 nós)
| Nó | Tipo | Função |
|----|------|--------|
| Schedule Trigger | scheduleTrigger | Cron: `*/5 9-19 * * 2-6` |
| DB - BuscaLembrete30min | httpRequest | Busca agendamentos em 30-89min |
| TemLembretePendente | filter | Verifica se há registros |
| Atualiza_Enviando | nocoDb | Marca como "Enviando" |
| Code in JavaScript | code | Formata dados do lembrete |
| Mensagem_Personalizada | evolutionApi | Envia WhatsApp |
| Atualiza lembrete_enviado | nocoDb | Marca como "Confirmado" |

### Manutenção — Vencidos (5 nós)
| Nó | Tipo | Função |
|----|------|--------|
| Agendados_Vencidos | scheduleTrigger | Cron: `0 9-18 * * 2-6` |
| DB - BuscaAgendadosVencidos | httpRequest | Busca agendamentos passados |
| IF - TemAgendadosVencidos | if | Verifica se há registros |
| Split Out1 | splitOut | Itera pelos registros |
| DB - MarcaRealizado | httpRequest | PATCH status = Realizado |

### Manutenção — Limpeza Noturna (4 nós)
| Nó | Tipo | Função |
|----|------|--------|
| Limpeza_Noturna | scheduleTrigger | Cron: `0 3 * * *` |
| DB - BuscaRegistrosAntigos | httpRequest | Busca todos os registros (limit 100) |
| Split Out | splitOut | Itera pelos registros |
| Filtro - Identifica Datas Antigas | filter | Filtra datas anteriores a hoje |
| DB - DeletaAntigo | httpRequest | DELETE no NocoDB |

## Regras do Sistema Prompt

1. **Horários bloqueados no almoço:** 11:00, 11:30, 12:00, 12:30
2. **Sempre executar duas ferramentas antes de mostrar horários:** `horarios_disponiveis` + `verificar_ocupados`
3. **Nome completo sempre obrigatório** — nunca assumir identidade anterior
4. **Telefone fixo** — `$('dados').item.json.telefone` — nunca pedir ao cliente
5. **Limite de 3 tentativas** sem concluir o agendamento → encaminhar para o Danilo
6. **Remarcação:** criar novo → deletar o cancelado (nunca ao contrário)
7. **Em caso de erro de ferramenta:** não tentar de novo, informar problema técnico

## Credenciais Utilizadas

| Credencial | Uso |
|------------|-----|
| `Evolução_Global` | Evolution API (envio, áudio, lembrete) |
| `NocoDB_Geral` | Todas as operações NocoDB |
| `resdis_memoria` | Redis (buffer + chat memory) |
| `Google Gemini flash` | LLM |
| `Bearer Auth account` | Groq Whisper API |
| `garagembarber` | Header Auth para presença "digitando" |
