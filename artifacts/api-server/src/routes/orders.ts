import { Router } from "express";
import { db, foodOrdersTable, foodOrderItemsTable, menuItemsTable, bookingsTable, roomsTable, guestsTable } from "@workspace/db";
import { eq, sql, inArray } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

async function getOrderWithDetails(id: number) {
  const [order] = await db.select().from(foodOrdersTable).where(eq(foodOrdersTable.id, id)).limit(1);
  if (!order) return null;

  const items = await db.select({ oi: foodOrderItemsTable, mi: menuItemsTable })
    .from(foodOrderItemsTable)
    .leftJoin(menuItemsTable, eq(foodOrderItemsTable.menuItemId, menuItemsTable.id))
    .where(eq(foodOrderItemsTable.orderId, id));

  const [bookingRow] = await db.select({ booking: bookingsTable, room: roomsTable, guest: guestsTable })
    .from(bookingsTable)
    .leftJoin(roomsTable, eq(bookingsTable.roomId, roomsTable.id))
    .leftJoin(guestsTable, eq(bookingsTable.guestId, guestsTable.id))
    .where(eq(bookingsTable.id, order.bookingId))
    .limit(1);

  return { ...order, items, booking: bookingRow };
}

function serializeOrder(o: any) {
  return {
    id: o.id,
    bookingId: o.bookingId,
    status: o.status,
    remarks: o.remarks,
    totalAmount: parseFloat(o.totalAmount),
    createdAt: o.createdAt instanceof Date ? o.createdAt.toISOString() : o.createdAt,
    items: (o.items || []).map((row: any) => ({
      id: row.oi?.id,
      menuItemId: row.oi?.menuItemId,
      quantity: row.oi?.quantity,
      unitPrice: parseFloat(row.oi?.unitPrice || "0"),
      menuItem: row.mi ? {
        ...row.mi,
        price: parseFloat(row.mi.price),
        createdAt: row.mi.createdAt instanceof Date ? row.mi.createdAt.toISOString() : row.mi.createdAt,
      } : undefined,
    })),
    booking: o.booking ? {
      ...o.booking.booking,
      createdAt: o.booking.booking?.createdAt instanceof Date ? o.booking.booking?.createdAt.toISOString() : o.booking.booking?.createdAt,
      room: o.booking.room ? { ...o.booking.room, pricePerNight: parseFloat(o.booking.room.pricePerNight), createdAt: o.booking.room.createdAt instanceof Date ? o.booking.room.createdAt.toISOString() : o.booking.room.createdAt } : undefined,
      guest: o.booking.guest ? { ...o.booking.guest, createdAt: o.booking.guest.createdAt instanceof Date ? o.booking.guest.createdAt.toISOString() : o.booking.guest.createdAt } : undefined,
    } : undefined,
  };
}

// GET /orders
router.get("/", requireAuth, async (req, res) => {
  const { status, bookingId } = req.query;
  let orders = await db.select().from(foodOrdersTable).orderBy(sql`${foodOrdersTable.createdAt} DESC`);

  if (status) orders = orders.filter(o => o.status === status);
  if (bookingId) orders = orders.filter(o => o.bookingId === parseInt(bookingId as string, 10));

  const detailed = await Promise.all(orders.map(o => getOrderWithDetails(o.id)));
  res.json(detailed.filter(Boolean).map(serializeOrder));
});

// GET /orders/kitchen
router.get("/kitchen", requireAuth, async (req, res) => {
  const all = await db.select().from(foodOrdersTable).orderBy(sql`${foodOrdersTable.createdAt} ASC`);
  const detailed = await Promise.all(all.map(o => getOrderWithDetails(o.id)));
  const valid = detailed.filter(Boolean) as any[];

  res.json({
    pending: valid.filter(o => o.status === "pending").map(serializeOrder),
    preparing: valid.filter(o => o.status === "preparing").map(serializeOrder),
    served: valid.filter(o => o.status === "served").slice(0, 10).map(serializeOrder),
  });
});

// POST /orders
router.post("/", requireAuth, async (req, res) => {
  const { bookingId, remarks, items } = req.body;
  if (!bookingId || !items || !items.length) {
    res.status(400).json({ error: "bookingId and items required" }); return;
  }

  // Calculate total from menu items
  let totalAmount = 0;
  const itemDetails: { menuItemId: number; quantity: number; price: number }[] = [];

  for (const item of items) {
    const [mi] = await db.select().from(menuItemsTable).where(eq(menuItemsTable.id, item.menuItemId)).limit(1);
    if (!mi) { res.status(400).json({ error: `Menu item ${item.menuItemId} not found` }); return; }
    const price = parseFloat(mi.price);
    totalAmount += price * item.quantity;
    itemDetails.push({ menuItemId: item.menuItemId, quantity: item.quantity, price });
  }

  const [order] = await db.insert(foodOrdersTable).values({
    bookingId, remarks, totalAmount: totalAmount.toString(),
  }).returning();

  for (const item of itemDetails) {
    await db.insert(foodOrderItemsTable).values({
      orderId: order!.id, menuItemId: item.menuItemId, quantity: item.quantity,
      unitPrice: item.price.toString(),
    });
  }

  const full = await getOrderWithDetails(order!.id);
  res.status(201).json(serializeOrder(full));
});

// GET /orders/:id
router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const order = await getOrderWithDetails(id);
  if (!order) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeOrder(order));
});

// PATCH /orders/:id
router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const { status, remarks } = req.body;

  await db.update(foodOrdersTable).set({
    ...(status && { status }), ...(remarks !== undefined && { remarks }),
  }).where(eq(foodOrdersTable.id, id));

  const order = await getOrderWithDetails(id);
  if (!order) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeOrder(order));
});

export { router as ordersRouter };
