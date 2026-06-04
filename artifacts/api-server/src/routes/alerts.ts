import { Router, type IRouter } from "express";
import { getFortaAlerts } from "../lib/forta";
import { GetFortaAlertsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/alerts", async (req, res): Promise<void> => {
  const parsed = GetFortaAlertsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { address, limit } = parsed.data;
  const alerts = await getFortaAlerts(address ?? undefined, limit ?? 20);
  res.json(alerts);
});

export default router;
