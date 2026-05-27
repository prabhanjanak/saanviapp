import { Router } from "express";
import { db, bookingsTable, roomsTable, guestsTable } from "@workspace/db";
import { eq, and, or, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

function serializeBooking(b: any) {
  return {
    ...b,
    createdAt: b.createdAt instanceof Date ? b.createdAt.toISOString() : b.createdAt,
    room: b.room ? {
      ...b.room,
      pricePerNight: parseFloat(b.room.pricePerNight),
      createdAt: b.room.createdAt instanceof Date ? b.room.createdAt.toISOString() : b.room.createdAt,
    } : undefined,
    guest: b.guest ? {
      ...b.guest,
      createdAt: b.guest.createdAt instanceof Date ? b.guest.createdAt.toISOString() : b.guest.createdAt,
    } : undefined,
  };
}

async function getBookingWithRelations(id: number) {
  const result = await db
    .select({
      booking: bookingsTable,
      room: roomsTable,
      guest: guestsTable,
    })
    .from(bookingsTable)
    .leftJoin(roomsTable, eq(bookingsTable.roomId, roomsTable.id))
    .leftJoin(guestsTable, eq(bookingsTable.guestId, guestsTable.id))
    .where(eq(bookingsTable.id, id))
    .limit(1);

  if (!result.length) return null;
  const row = result[0]!;
  return { ...row.booking, room: row.room, guest: row.guest };
}

// GET /bookings
router.get("/", requireAuth, async (req, res) => {
  const { status, date } = req.query;

  const rows = await db
    .select({ booking: bookingsTable, room: roomsTable, guest: guestsTable })
    .from(bookingsTable)
    .leftJoin(roomsTable, eq(bookingsTable.roomId, roomsTable.id))
    .leftJoin(guestsTable, eq(bookingsTable.guestId, guestsTable.id))
    .orderBy(sql`${bookingsTable.createdAt} DESC`);

  let results = rows.map(r => ({ ...r.booking, room: r.room, guest: r.guest }));

  if (status) results = results.filter(b => b.status === status);
  if (date) results = results.filter(b => b.checkIn === date || b.checkOut === date);

  res.json(results.map(serializeBooking));
});

// GET /bookings/today
router.get("/today", requireAuth, async (req, res) => {
  const today = new Date().toISOString().split("T")[0]!;

  const rows = await db
    .select({ booking: bookingsTable, room: roomsTable, guest: guestsTable })
    .from(bookingsTable)
    .leftJoin(roomsTable, eq(bookingsTable.roomId, roomsTable.id))
    .leftJoin(guestsTable, eq(bookingsTable.guestId, guestsTable.id));

  const all = rows.map(r => ({ ...r.booking, room: r.room, guest: r.guest }));
  const checkIns = all.filter(b => b.checkIn === today && b.status !== "cancelled");
  const checkOuts = all.filter(b => b.checkOut === today && b.status !== "cancelled");

  res.json({ checkIns: checkIns.map(serializeBooking), checkOuts: checkOuts.map(serializeBooking) });
});

// POST /bookings
router.post("/", requireAuth, async (req, res) => {
  const { roomId, guestId, checkIn, checkOut, numberOfGuests, specialRequests, remarks } = req.body;
  if (!roomId || !guestId || !checkIn || !checkOut) {
    res.status(400).json({ error: "Missing required fields" }); return;
  }

  const [booking] = await db.insert(bookingsTable).values({
    roomId, guestId, checkIn, checkOut,
    numberOfGuests: numberOfGuests || 1,
    specialRequests, remarks,
  }).returning();

  // Mark room as occupied
  await db.update(roomsTable).set({ status: "occupied" }).where(eq(roomsTable.id, roomId));

  const full = await getBookingWithRelations(booking!.id);
  res.status(201).json(serializeBooking(full));
});

// GET /bookings/:id
router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const booking = await getBookingWithRelations(id);
  if (!booking) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeBooking(booking));
});

// PATCH /bookings/:id
router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const { checkIn, checkOut, numberOfGuests, status, paymentStatus, specialRequests, remarks } = req.body;

  await db.update(bookingsTable).set({
    ...(checkIn && { checkIn }), ...(checkOut && { checkOut }),
    ...(numberOfGuests !== undefined && { numberOfGuests }),
    ...(status && { status }), ...(paymentStatus && { paymentStatus }),
    ...(specialRequests !== undefined && { specialRequests }),
    ...(remarks !== undefined && { remarks }),
  }).where(eq(bookingsTable.id, id));

  const booking = await getBookingWithRelations(id);
  if (!booking) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeBooking(booking));
});

// DELETE /bookings/:id
router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const [b] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id)).limit(1);
  if (b) {
    await db.update(bookingsTable).set({ status: "cancelled" }).where(eq(bookingsTable.id, id));
    await db.update(roomsTable).set({ status: "available" }).where(eq(roomsTable.id, b.roomId));
  }
  res.status(204).send();
});

// POST /bookings/:id/checkin
router.post("/:id/checkin", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  await db.update(bookingsTable).set({ status: "checked_in" }).where(eq(bookingsTable.id, id));
  const booking = await getBookingWithRelations(id);
  if (!booking) { res.status(404).json({ error: "Not found" }); return; }
  await db.update(roomsTable).set({ status: "occupied" }).where(eq(roomsTable.id, booking.roomId));
  res.json(serializeBooking(booking));
});

// POST /bookings/:id/checkout
router.post("/:id/checkout", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  await db.update(bookingsTable).set({ status: "checked_out" }).where(eq(bookingsTable.id, id));
  const booking = await getBookingWithRelations(id);
  if (!booking) { res.status(404).json({ error: "Not found" }); return; }
  await db.update(roomsTable).set({ status: "cleaning" }).where(eq(roomsTable.id, booking.roomId));
  res.json(serializeBooking(booking));
});

export { router as bookingsRouter };
