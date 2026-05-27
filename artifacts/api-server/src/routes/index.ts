import { Router, type IRouter } from "express";
import healthRouter from "./health";
import { authRouter } from "./auth";
import { usersRouter } from "./users";
import { roomsRouter } from "./rooms";
import { guestsRouter } from "./guests";
import { bookingsRouter } from "./bookings";
import { menuRouter } from "./menu";
import { ordersRouter } from "./orders";
import { activitiesRouter, activityBookingsRouter } from "./activities";
import { billsRouter } from "./bills";
import { dashboardRouter } from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/rooms", roomsRouter);
router.use("/guests", guestsRouter);
router.use("/bookings", bookingsRouter);
router.use("/menu", menuRouter);
router.use("/orders", ordersRouter);
router.use("/activities", activitiesRouter);
router.use("/activity-bookings", activityBookingsRouter);
router.use("/bills", billsRouter);
router.use("/dashboard", dashboardRouter);

export default router;
