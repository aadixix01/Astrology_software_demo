import { Router } from "express";
import { getUserKundliDetilas } from "./kundliEngine.controller";
const kundliRouter = Router();

kundliRouter.post("/genrate-kundli", getUserKundliDetilas);

export default kundliRouter;
