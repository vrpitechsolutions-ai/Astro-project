
import express from "express";
import pool from "./database/connection";
import authRoutes from "./routes/auth.routes";
const app = express();

app.use(express.json());
app.use("/api/auth", authRoutes);
app.get("/health", (_req, res) => {
  res.json({
    status: "OK",
    message: "AstroConnect backend running",
  });
});

app.get("/db-test", async (_req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      status: "success",
      time: result.rows[0].now,
    });
  } catch (error) {
    console.error("DATABASE ERROR:", error);

    res.status(500).json({
      status: "error",
      message: "Database connection failed",
    });
  }
});

export default app;
