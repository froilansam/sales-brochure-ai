import { Router } from "express";
import { generateBrochure } from "../controller/ai.controller.js";

export const aiRouter = Router();

aiRouter.post("/brochure", generateBrochure);
