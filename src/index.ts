import express, { Request, Response } from "express";
import { Pool } from "pg";

const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT) || 3000;
const APP_NAME = process.env.APP_NAME || "APE-Multicapa";
const APP_ENV = process.env.NODE_ENV || "development";

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
});

async function initDb(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS items (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

app.get("/health", async (_req: Request, res: Response) => {
  try {
    const result = await pool.query("SELECT NOW() AS db_time");
    res.json({
      status: "ok",
      app: APP_NAME,
      env: APP_ENV,
      dbTime: result.rows[0].db_time,
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: String(error) });
  }
});

app.get("/items", async (_req: Request, res: Response) => {
  try {
    const result = await pool.query("SELECT * FROM items ORDER BY id ASC");
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ status: "error", message: String(error) });
  }
});

app.post("/items", async (req: Request, res: Response) => {
  const { name } = req.body as { name?: string };
  if (!name || !name.trim()) {
    res.status(400).json({ error: "El campo 'name' es obligatorio" });
    return;
  }
  try {
    const result = await pool.query(
      "INSERT INTO items (name) VALUES ($1) RETURNING *",
      [name.trim()]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ status: "error", message: String(error) });
  }
});

initDb()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`[${APP_NAME}] Servidor activo en puerto ${PORT} (${APP_ENV})`);
    });
  })
  .catch((err) => {
    console.error("Error inicializando la base de datos:", err);
    process.exit(1);
  });