import { Router } from "express";
import { db, activitiesTable, activityBookingsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";

const activitiesRouter = Router();
const activityBookingsRouter = Router();

function serializeActivity(a: typeof activitiesTable.$inferSelect) {
  return { ...a, pricePerPerson: parseFloat(a.pricePerPerson), createdAt: a.createdAt.toISOString() };
}

function serializeActivityBooking(ab: any) {
  return {
    ...ab,
    totalAmount: parseFloat(ab.totalAmount),
    createdAt: ab.createdAt instanceof Date ? ab.createdAt.toISOString() : ab.createdAt,
    activity: ab.activity ? serializeActivity(ab.activity) : undefined,
  };
}

// ── ACTIVITIES ─────────────────────────────────────────────────────────────

// GET /activities
activitiesRouter.get("/", requireAuth, async (req, res) => {
  const acts = await db.select().from(activitiesTable).orderBy(activitiesTable.name);
  res.json(acts.map(serializeActivity));
});

// POST /activities
activitiesRouter.post("/", requireAuth, requireRole("admin", "management"), async (req, res) => {
  const { name, description, pricePerPerson, isActive } = req.body;
  if (!name || pricePerPerson === undefined) { res.status(400).json({ error: "Missing required fields" }); return; }
  const [act] = await db.insert(activitiesTable).values({
    name, description, pricePerPerson: pricePerPerson.toString(), isActive: isActive ?? true,
  }).returning();
  res.status(201).json(serializeActivity(act!));
});

// PATCH /activities/:id
activitiesRouter.patch("/:id", requireAuth, requireRole("admin", "management"), async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const { name, description, pricePerPerson, isActive } = req.body;
  const [act] = await db.update(activitiesTable).set({
    ...(name && { name }), ...(description !== undefined && { description }),
    ...(pricePerPerson !== undefined && { pricePerPerson: pricePerPerson.toString() }),
    ...(isActive !== undefined && { isActive }),
  }).where(eq(activitiesTable.id, id)).returning();
  if (!act) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeActivity(act));
});

// DELETE /activities/:id
activitiesRouter.delete("/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  await db.delete(activitiesTable).where(eq(activitiesTable.id, id));
  res.status(204).send();
});

// ── ACTIVITY BOOKINGS ──────────────────────────────────────────────────────

// GET /activity-bookings
activityBookingsRouter.get("/", requireAuth, async (req, res) => {
  const { bookingId } = req.query;
  const rows = await db.select({ ab: activityBookingsTable, a: activitiesTable })
    .from(activityBookingsTable)
    .leftJoin(activitiesTable, eq(activityBookingsTable.activityId, activitiesTable.id))
    .orderBy(sql`${activityBookingsTable.createdAt} DESC`);

  let results = rows.map(r => ({ ...r.ab, activity: r.a }));
  if (bookingId) results = results.filter(r => r.bookingId === parseInt(bookingId as string, 10));
  res.json(results.map(serializeActivityBooking));
});

// POST /activity-bookings
activityBookingsRouter.post("/", requireAuth, async (req, res) => {
  const { bookingId, activityId, quantity } = req.body;
  if (!bookingId || !activityId || !quantity) { res.status(400).json({ error: "Missing required fields" }); return; }

  const [act] = await db.select().from(activitiesTable).where(eq(activitiesTable.id, activityId)).limit(1);
  if (!act) { res.status(404).json({ error: "Activity not found" }); return; }

  const total = parseFloat(act.pricePerPerson) * quantity;
  const [ab] = await db.insert(activityBookingsTable).values({
    bookingId, activityId, quantity, totalAmount: total.toString(),
  }).returning();

  const [row] = await db.select({ ab: activityBookingsTable, a: activitiesTable })
    .from(activityBookingsTable)
    .leftJoin(activitiesTable, eq(activityBookingsTable.activityId, activitiesTable.id))
    .where(eq(activityBookingsTable.id, ab!.id));

  res.status(201).json(serializeActivityBooking({ ...row!.ab, activity: row!.a }));
});

// DELETE /activity-bookings/:id
activityBookingsRouter.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  await db.delete(activityBookingsTable).where(eq(activityBookingsTable.id, id));
  res.status(204).send();
});

export { activitiesRouter, activityBookingsRouter };
