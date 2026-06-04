import { Router, type IRouter } from "express";
import healthRouter from "./health";
import analysisRouter from "./analysis";
import alertsRouter from "./alerts";
import chatRouter from "./chat";

const router: IRouter = Router();

router.use(healthRouter);
router.use(chatRouter);
router.use(analysisRouter);
router.use(alertsRouter);

export default router;
