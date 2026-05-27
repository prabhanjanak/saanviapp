import { Router } from "express";
import { db, guestsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

function serializeGuest(g: typeof guestsTable.$inferSelect) {
  return { ...g, createdAt: g.createdAt.toISOString() };
}

router.get("/", requireAuth, async (req, res) => {
  const guests = await db.select().from(guestsTable).orderBy(guestsTable.createdAt);
  res.json(guests.map(serializeGuest));
});

router.post("/", requireAuth, async (req, res) => {
  const { name, phone, email, address, idProofType, idProofNumber } = req.body;
  if (!name || !phone) { res.status(400).json({ error: "Name and phone required" }); return; }
  const [guest] = await db.insert(guestsTable).values({ name, phone, email, address, idProofType, idProofNumber }).returning();
  res.status(201).json(serializeGuest(guest!));
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const [guest] = await db.select().from(guestsTable).where(eq(guestsTable.id, id)).limit(1);
  if (!guest) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeGuest(guest));
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const { name, phone, email, address, idProofType, idProofNumber } = req.body;
  const [guest] = await db.update(guestsTable).set({
    ...(name && { name }), ...(phone && { phone }),
    ...(email !== undefined && { email }), ...(address !== undefined && { address }),
    ...(idProofType !== undefined && { idProofType }), ...(idProofNumber !== undefined && { idProofNumber }),
  }).where(eq(guestsTable.id, id)).returning();
  if (!guest) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeGuest(guest));
});

export { router as guestsRouter };
