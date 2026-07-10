import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dashboardRouter from "./dashboard";
import usersRouter from "./users";
import bodasRouter from "./bodas";
import requestsRouter from "./requests";

const router: IRouter = Router();

router.use(healthRouter);
router.use(dashboardRouter);
router.use(usersRouter);
router.use(bodasRouter);
router.use(requestsRouter);

export default router;
