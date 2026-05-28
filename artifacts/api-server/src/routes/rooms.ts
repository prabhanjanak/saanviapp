import { Router } from "express";
import { db, roomsTable, bookingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

function serializeRoom(room: typeof roomsTable.$inferSelect) {
  return {
    ...room,
    pricePerNight: parseFloat(room.pricePerNight),
    createdAt: room.createdAt.toISOString(),
  };
}

// GET /rooms
router.get("/", requireAuth, async (req, res) => {
  const { status } = req.query;
  let query = db.select().from(roomsTable);
  const rooms = await (status
    ? db.select().from(roomsTable).where(eq(roomsTable.status, status as string))
    : db.select().from(roomsTable));
  res.json(rooms.map(serializeRoom));
});

// POST /rooms
router.post("/", requireAuth, async (req, res) => {
  const { roomNumber, type, capacity, pricePerNight, notes, imageUrl } = req.body;
  if (!roomNumber || !type || !capacity || !pricePerNight) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const [room] = await db.insert(roomsTable).values({
    roomNumber, type, capacity, pricePerNight: pricePerNight.toString(), notes, imageUrl,
  }).returning();

  res.status(201).json(serializeRoom(room!));
});

// GET /rooms/:id
router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const [room] = await db.select().from(roomsTable).where(eq(roomsTable.id, id)).limit(1);
  if (!room) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeRoom(room));
});

// PATCH /rooms/:id
router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const { roomNumber, type, capacity, pricePerNight, status, notes, imageUrl } = req.body;

  const [room] = await db.update(roomsTable).set({
    ...(roomNumber && { roomNumber }),
    ...(type && { type }),
    ...(capacity !== undefined && { capacity }),
    ...(pricePerNight !== undefined && { pricePerNight: pricePerNight.toString() }),
    ...(status && { status }),
    ...(notes !== undefined && { notes }),
    ...(imageUrl !== undefined && { imageUrl }),
  }).where(eq(roomsTable.id, id)).returning();

  if (!room) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeRoom(room));
});

// DELETE /rooms/:id
router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);

  // Check for linked bookings first
  const { bookingsTable } = await import("@workspace/db");
  const linked = await db.select({ id: bookingsTable.id })
    .from(bookingsTable)
    .where(eq(bookingsTable.roomId, id))
    .limit(1);

  if (linked.length > 0) {
    res.status(409).json({ error: "Cannot delete room — it has existing bookings. Remove the bookings first or mark the room as inactive." });
    return;
  }

  await db.delete(roomsTable).where(eq(roomsTable.id, id));
  res.status(204).send();
});

// PATCH /rooms/:id/status
router.patch("/:id/status", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const { status, notes } = req.body;
  if (!status) { res.status(400).json({ error: "Status required" }); return; }

  const [room] = await db.update(roomsTable)
    .set({ status, ...(notes !== undefined && { notes }) })
    .where(eq(roomsTable.id, id))
    .returning();

  if (!room) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeRoom(room));
});

export { router as roomsRouter };
