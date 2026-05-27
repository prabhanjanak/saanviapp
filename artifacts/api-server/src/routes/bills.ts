import { Router } from "express";
import { db, billsTable, bookingsTable, foodOrdersTable, activityBookingsTable, roomsTable, guestsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";

const router = Router();

function parseDec(v: string | null | undefined): number {
  return parseFloat(v ?? "0");
}

async function serializeBill(bill: typeof billsTable.$inferSelect) {
  const rows = await db.select({ booking: bookingsTable, room: roomsTable, guest: guestsTable })
    .from(bookingsTable)
    .leftJoin(roomsTable, eq(bookingsTable.roomId, roomsTable.id))
    .leftJoin(guestsTable, eq(bookingsTable.guestId, guestsTable.id))
    .where(eq(bookingsTable.id, bill.bookingId))
    .limit(1);

  const row = rows[0];
  return {
    id: bill.id,
    bookingId: bill.bookingId,
    roomCharges: parseDec(bill.roomCharges),
    foodCharges: parseDec(bill.foodCharges),
    activityCharges: parseDec(bill.activityCharges),
    discountAmount: parseDec(bill.discountAmount),
    extraCharges: parseDec(bill.extraCharges),
    taxAmount: parseDec(bill.taxAmount),
    totalAmount: parseDec(bill.totalAmount),
    paymentStatus: bill.paymentStatus,
    paymentMethod: bill.paymentMethod,
    notes: bill.notes,
    createdAt: bill.createdAt.toISOString(),
    booking: row ? {
      ...row.booking,
      createdAt: row.booking.createdAt.toISOString(),
      room: row.room ? { ...row.room, pricePerNight: parseDec(row.room.pricePerNight), createdAt: row.room.createdAt.toISOString() } : undefined,
      guest: row.guest ? { ...row.guest, createdAt: row.guest.createdAt.toISOString() } : undefined,
    } : undefined,
  };
}

// GET /bills
router.get("/", requireAuth, async (req, res) => {
  const bills = await db.select().from(billsTable).orderBy(sql`${billsTable.createdAt} DESC`);
  const serialized = await Promise.all(bills.map(serializeBill));
  res.json(serialized);
});

// POST /bills/:bookingId/generate
router.post("/:bookingId/generate", requireAuth, requireRole("admin", "management"), async (req, res) => {
  const bookingId = parseInt(req.params.bookingId!, 10);

  const [booking] = await db.select({ b: bookingsTable, r: roomsTable })
    .from(bookingsTable)
    .leftJoin(roomsTable, eq(bookingsTable.roomId, roomsTable.id))
    .where(eq(bookingsTable.id, bookingId))
    .limit(1);

  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }

  // Room charges: nights × pricePerNight
  const checkIn = new Date(booking.b.checkIn);
  const checkOut = new Date(booking.b.checkOut);
  const nights = Math.max(1, Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)));
  const pricePerNight = parseDec(booking.r?.pricePerNight);
  const roomCharges = nights * pricePerNight;

  // Food charges
  const orders = await db.select().from(foodOrdersTable).where(eq(foodOrdersTable.bookingId, bookingId));
  const foodCharges = orders.reduce((sum, o) => sum + parseDec(o.totalAmount), 0);

  // Activity charges
  const actBookings = await db.select().from(activityBookingsTable).where(eq(activityBookingsTable.bookingId, bookingId));
  const activityCharges = actBookings.reduce((sum, a) => sum + parseDec(a.totalAmount), 0);

  const subtotal = roomCharges + foodCharges + activityCharges;
  const taxRate = 0.12; // 12% GST
  const taxAmount = subtotal * taxRate;
  const totalAmount = subtotal + taxAmount;

  // Upsert bill
  const existing = await db.select().from(billsTable).where(eq(billsTable.bookingId, bookingId)).limit(1);
  let bill: typeof billsTable.$inferSelect;

  if (existing.length) {
    const [updated] = await db.update(billsTable).set({
      roomCharges: roomCharges.toString(), foodCharges: foodCharges.toString(),
      activityCharges: activityCharges.toString(), taxAmount: taxAmount.toString(),
      totalAmount: totalAmount.toString(),
    }).where(eq(billsTable.bookingId, bookingId)).returning();
    bill = updated!;
  } else {
    const [created] = await db.insert(billsTable).values({
      bookingId, roomCharges: roomCharges.toString(), foodCharges: foodCharges.toString(),
      activityCharges: activityCharges.toString(), taxAmount: taxAmount.toString(),
      totalAmount: totalAmount.toString(), paymentStatus: "pending",
    }).returning();
    bill = created!;
  }

  res.json(await serializeBill(bill));
});

// GET /bills/:id
router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const [bill] = await db.select().from(billsTable).where(eq(billsTable.id, id)).limit(1);
  if (!bill) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await serializeBill(bill));
});

// PATCH /bills/:id
router.patch("/:id", requireAuth, requireRole("admin", "management"), async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const { paymentStatus, paymentMethod, discountAmount, extraCharges, notes } = req.body;

  const [existing] = await db.select().from(billsTable).where(eq(billsTable.id, id)).limit(1);
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }

  // Recalculate total with discounts/extras
  const subtotal = parseDec(existing.roomCharges) + parseDec(existing.foodCharges) + parseDec(existing.activityCharges);
  const discount = discountAmount !== undefined ? parseFloat(discountAmount) : parseDec(existing.discountAmount);
  const extra = extraCharges !== undefined ? parseFloat(extraCharges) : parseDec(existing.extraCharges);
  const taxAmount = (subtotal - discount + extra) * 0.12;
  const totalAmount = subtotal - discount + extra + taxAmount;

  const [bill] = await db.update(billsTable).set({
    ...(paymentStatus && { paymentStatus }),
    ...(paymentMethod && { paymentMethod }),
    ...(discountAmount !== undefined && { discountAmount: discount.toString() }),
    ...(extraCharges !== undefined && { extraCharges: extra.toString() }),
    ...(notes !== undefined && { notes }),
    taxAmount: taxAmount.toString(),
    totalAmount: totalAmount.toString(),
  }).where(eq(billsTable.id, id)).returning();

  res.json(await serializeBill(bill!));
});

export { router as billsRouter };
