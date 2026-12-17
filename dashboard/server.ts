import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse JSON
  app.use(express.json());

  // API Routes
  app.get("/api/appointments", async (req, res) => {
    console.log(`[API] ${req.method} ${req.url} - Buscando dados via n8n...`);
    
    const N8N_URL = process.env.N8N_URL || 'https://n8n.automatech.sbs/webhook/dados-garber';

    const MOCK_DATA = [
      { id: 101, cliente_nome: "Thales Oliveira", telefone: "(11) 98877-6655", servico: "Corte + Barba", dia_semana: "Sexta-feira", data: "2026-04-28", hora: "09:00", status: "Agendado", lembrete_enviado: true },
      { id: 102, cliente_nome: "Marcos Vinícius", telefone: "(11) 97766-5544", servico: "Corte", dia_semana: "Sexta-feira", data: "2026-04-28", hora: "10:30", status: "Agendado", lembrete_enviado: false },
      { id: 103, cliente_nome: "André Santos", telefone: "(21) 96655-4433", servico: "Barba", dia_semana: "Quarta-feira", data: "2026-04-26", hora: "14:00", status: "Realizado", lembrete_enviado: true },
      { id: 104, cliente_nome: "João Gabriel", telefone: "(31) 95544-3322", servico: "Corte Infantil", dia_semana: "Terça-feira", data: "2026-04-25", hora: "16:45", status: "Realizado", lembrete_enviado: true },
      { id: 105, cliente_nome: "Ricardo Lima", telefone: "(11) 94433-2211", servico: "Corte + Barba", dia_semana: "Segunda-feira", data: "2026-04-24", hora: "11:15", status: "Realizado", lembrete_enviado: true },
      { id: 106, cliente_nome: "Felipe Mendes", telefone: "(11) 93322-1100", servico: "Corte", dia_semana: "Sábado", data: "2026-04-22", hora: "13:30", status: "Cancelado", lembrete_enviado: false },
      { id: 107, cliente_nome: "Lucas Pereira", telefone: "(15) 92211-0099", servico: "Corte + Barba", dia_semana: "Sexta-feira", data: "2026-04-28", hora: "17:00", status: "Agendado", lembrete_enviado: false },
      { id: 108, cliente_nome: "Gustavo Rocha", telefone: "(19) 91100-9988", servico: "Corte", dia_semana: "Sexta-feira", data: "2026-04-28", hora: "18:20", status: "Agendado", lembrete_enviado: true },
      { id: 109, cliente_nome: "Bruno Alves", telefone: "(11) 90099-8877", servico: "Barba", dia_semana: "Quinta-feira", data: "2026-04-27", hora: "08:15", status: "Realizado", lembrete_enviado: true },
      { id: 110, cliente_nome: "Caio Fernando", telefone: "(11) 91234-5678", servico: "Corte Infantil", dia_semana: "Quinta-feira", data: "2026-04-27", hora: "19:00", status: "Realizado", lembrete_enviado: true },
      { id: 111, cliente_nome: "Daniel Souza", telefone: "(11) 92345-6789", servico: "Corte + Barba", dia_semana: "Sexta-feira", data: "2026-04-28", hora: "20:00", status: "Agendado", lembrete_enviado: false },
      { id: 112, cliente_nome: "Hugo Boss", telefone: "(11) 93456-7890", servico: "Sobrancelha", dia_semana: "Quarta-feira", data: "2026-04-26", hora: "15:30", status: "Realizado", lembrete_enviado: true },
    ];

    let data = null;

    try {
      // Tenta buscar diretamente no n8n
      try {
        console.log("Fetching from n8n...");
        const response = await fetch(N8N_URL);
        
        if (response.ok) {
          const text = await response.text();
          if (text && text.trim()) {
            const result = JSON.parse(text);
            data = Array.isArray(result) ? result : (result.list || []);
            console.log(`Success from n8n: ${data.length} records`);
          } else {
            console.warn("n8n returned an empty response body.");
          }
        } else {
          const errorText = await response.text().catch(() => "No error body");
          console.error(`n8n returned ${response.status}: ${errorText}`);
        }
      } catch (e) {
        console.error("n8n fetch failed:", e);
      }

      // Se falhar ou estiver vazio, usa os dados de Mock atualizados
      if (false) { // Mock desativado - lista vazia é válida
        console.log("Using Mock Data for visualization...");
        data = MOCK_DATA;
      }

      res.json(data);
    } catch (criticalError) {
      console.error("CRITICAL API ERROR:", criticalError);
      res.json([]);
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
