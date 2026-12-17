
import express, { Request, Response } from "express";
import cors from "cors";
import { prisma } from "./config/prisma";

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "AstroConnect Backend is running!"
    });
});

// Database health check

app.get("/db-health", async (req: Request, res: Response) => {
    try {
        await prisma.$queryRaw`SELECT 1`;

        res.status(200).json({
            success: true,
            message: "Prisma connected to PostgreSQL successfully!"
        });

    } catch (error) {
        console.error("Database connection failed:", error);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});


export default app;
