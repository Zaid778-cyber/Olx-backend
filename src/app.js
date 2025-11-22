// ==================== APP CONFIGURATION ====================
// File: app.js

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public/temp"));
app.use(express.static("/dist"))
app.use(cookieParser());

// CHANGED: Fixed the route prefix - was "/api/v1/register" (incorrect)
// Now it's "/api/v1/users" so all routes start with /api/v1/users
import { router } from "./routes/user.routes.js";
app.use("/api/v1/users", router);

export default app;
