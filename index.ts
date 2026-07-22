import Database from "bun:sqlite";
import { join } from "path";

const db = new Database(process.env.DATABASE_URL || "./data/app.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    score INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )
`);

const publicDir = `${import.meta.dir}/public`;

function getLeaderboard() {
  return db
    .query("SELECT name, score, created_at FROM scores ORDER BY score DESC LIMIT 10")
    .all();
}

function addScore(name: string, score: number) {
  db.query("INSERT INTO scores (name, score) VALUES (?, ?)").run(name, score);
  return getLeaderboard();
}

export default {
  port: process.env.PORT || 3000,
  async fetch(req: Request) {
    const url = new URL(req.url);

    if (url.pathname === "/api/scores" && req.method === "GET") {
      return Response.json(getLeaderboard());
    }

    if (url.pathname === "/api/scores" && req.method === "POST") {
      const body = await req.json();
      const { name, score } = body;
      if (!name || typeof score !== "number") {
        return Response.json({ error: "Invalid payload" }, { status: 400 });
      }
      const trimmed = String(name).trim().slice(0, 16) || "Anonymous";
      return Response.json(addScore(trimmed, score));
    }

    // Static files
    let filePath =
      url.pathname === "/" ? `${publicDir}/index.html` : `${publicDir}${url.pathname}`;

    const file = Bun.file(filePath);
    if (await file.exists()) {
      return new Response(file);
    }

    return new Response("Not found", { status: 404 });
  },
};
