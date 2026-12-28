import { Router } from "express";
import liveCallDetailRouter from "../LiveCallDetails/liveCallDetail.router";

const router = Router();

router.use("/live-call-details", liveCallDetailRouter);

export default router;