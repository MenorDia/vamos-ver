import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import http from "http";
import Database from "better-sqlite3";

const db = new Database("chat.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT,
    content TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  const PORT = 3000;

  // WebSocket logic
  wss.on("connection", (ws) => {
    console.log("New client connected");

    // Send chat history
    const history = db.prepare("SELECT * FROM messages ORDER BY timestamp DESC LIMIT 50").all().reverse();
    ws.send(JSON.stringify({ type: "history", data: history }));

    ws.on("message", (message) => {
      try {
        const parsed = JSON.parse(message.toString());
        if (parsed.type === "chat") {
          const { username, content } = parsed.data;
          const stmt = db.prepare("INSERT INTO messages (username, content) VALUES (?, ?)");
          const info = stmt.run(username, content);
          
          const newMessage = {
            id: info.lastInsertRowid,
            username,
            content,
            timestamp: new Date().toISOString()
          };

          // Broadcast to all clients
          const broadcastData = JSON.stringify({ type: "chat", data: newMessage });
          wss.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(broadcastData);
            }
          });
        }
      } catch (err) {
        console.error("Error processing message:", err);
      }
    });

    ws.on("close", () => {
      console.log("Client disconnected");
    });
  });

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
