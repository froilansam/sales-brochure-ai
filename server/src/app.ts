import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env, isProduction } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import { apiRouter } from "./routes/index.js";

export function createApp() {
  // Gumagawa ng bagong Express app instance, ito yung main "server object" natin
  const app = express();

  // Nagse-set ng security HTTP headers para protected against common attacks (XSS, clickjacking, etc.)
  app.use(helmet());
  // Pinapayagan lang yung frontend origin (e.g. localhost:5173) na mag-request sa API natin
  app.use(cors({ origin: env.corsOrigin }));
  // Pina-parse yung JSON body ng request para magamit as req.body
  app.use(express.json());
  // Nilo-log bawat request sa console; "dev" ay short at colored, "combined" ay detailed para sa production
  app.use(morgan(isProduction ? "combined" : "dev"));

  // Lahat ng routes natin ay naka-prefix sa /api (e.g. /api/health)
  app.use("/api", apiRouter);

  // Kapag walang tumamang route sa taas, dito babagsak at magre-return ng 404
  app.use(notFound);
  // Huling middleware, sinasalo lahat ng errors at nire-return as JSON na may tamang status code
  app.use(errorHandler);

  // Ibinabalik yung configured app para i-start sa index.ts (or gamitin sa tests)
  return app;
}
