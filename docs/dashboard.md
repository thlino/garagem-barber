# Dashboard — Painel de Gestão

## Acesso

**URL produção:** https://garagem.automatech.sbs

## Stack

- React 18 + TypeScript
- Vite (bundler)
- Express (server.ts — serve o build e a API)
- Docker (Dockerfile incluso)

## Funcionalidades

- Contadores em tempo real: Total, Agendados, Realizados, Cancelados
- Gráfico de Serviços Populares
- Gráfico de Status dos Agendamentos
- Sync automático com countdown visual
- Horário local ao vivo

## Estrutura de arquivos

```
dashboard/
├── src/
│   ├── App.tsx       # Componente principal + toda a lógica de UI
│   ├── main.tsx      # Entry point React
│   └── index.css     # Estilos globais
├── server.ts          # Backend Express — serve build + proxy NocoDB
├── index.html         # Template HTML
├── vite.config.ts     # Configuração do Vite
├── tsconfig.json
├── package.json
├── Dockerfile
└── .env.example       # Variáveis de ambiente necessárias
```

## Variáveis de Ambiente

Ver `.env.example` para as variáveis necessárias (URL do NocoDB, token xc-token, etc.).

## Deploy

Hospedado no EasyPanel via Docker. Para atualizar:
1. Fazer push das alterações no repositório
2. Redeployar no EasyPanel
