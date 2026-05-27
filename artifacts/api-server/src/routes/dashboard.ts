import { Router } from "express";
import { db, roomsTable, bookingsTable, billsTable, foodOrdersTable, usersTable } from "@workspace/db";
import { eq, sql, and, gte, lte } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

function parseDec(v: string | null | undefined): number {
  return parseFloat(v ?? "0");
}

// GET /dashboard/summary
router.get("/summary", requireAuth, async (req, res) => {
  const today = new Date().toISOString().split("T")[0]!;

  const [rooms, bookings, bills, orders] = await Promise.all([
    db.select().from(roomsTable),
    db.select().from(bookingsTable),
    db.select().from(billsTable),
    db.select().from(foodOrdersTable),
  ]);

  const totalRooms = rooms.length;
  const availableRooms = rooms.filter(r => r.status === "available").length;
  const occupiedRooms = rooms.filter(r => r.status === "occupied").length;
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  const activeBookings = bookings.filter(b => ["confirmed", "checked_in"].includes(b.status)).length;
  const totalBookings = bookings.length;

  const todayCheckIns = bookings.filter(b => b.checkIn === today && b.status !== "cancelled").length;
  const todayCheckOuts = bookings.filter(b => b.checkOut === today && b.status !== "cancelled").length;

  const totalRevenue = bills.reduce((sum, b) => sum + parseDec(b.totalAmount), 0);

  // Monthly revenue (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const monthlyRevenue = bills
    .filter(b => b.createdAt >= thirtyDaysAgo)
    .reduce((sum, b) => sum + parseDec(b.totalAmount), 0);

  const pendingOrders = orders.filter(o => o.status === "pending").length;

  res.json({
    totalBookings, activeBookings, availableRooms, totalRooms,
    todayCheckIns, todayCheckOuts, totalRevenue, occupancyRate,
    monthlyRevenue, pendingOrders,
  });
});

// GET /dashboard/occupancy
router.get("/occupancy", requireAuth, async (req, res) => {
  const rooms = await db.select().from(roomsTable);

  const statusCounts: Record<string, number> = {};
  const typeCounts: Record<string, { total: number; occupied: number }> = {};

  for (const room of rooms) {
    statusCounts[room.status] = (statusCounts[room.status] || 0) + 1;

    if (!typeCounts[room.type]) typeCounts[room.type] = { total: 0, occupied: 0 };
    typeCounts[room.type]!.total++;
    if (room.status === "occupied") typeCounts[room.type]!.occupied++;
  }

  res.json({
    byStatus: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
    byType: Object.entries(typeCounts).map(([type, counts]) => ({ type, ...counts })),
  });
});

// GET /dashboard/revenue
router.get("/revenue", requireAuth, async (req, res) => {
  const bills = await db.select().from(billsTable);

  // Last 30 days daily revenue
  const daily: Record<string, number> = {};
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    daily[d.toISOString().split("T")[0]!] = 0;
  }

  let roomRevenue = 0, foodRevenue = 0, activityRevenue = 0;

  for (const bill of bills) {
    const dateKey = bill.createdAt.toISOString().split("T")[0]!;
    if (daily[dateKey] !== undefined) {
      daily[dateKey]! += parseDec(bill.totalAmount);
    }
    roomRevenue += parseDec(bill.roomCharges);
    foodRevenue += parseDec(bill.foodCharges);
    activityRevenue += parseDec(bill.activityCharges);
  }

  const totalRevenue = roomRevenue + foodRevenue + activityRevenue;

  res.json({
    daily: Object.entries(daily).map(([date, revenue]) => ({ date, revenue })),
    roomRevenue, foodRevenue, activityRevenue, totalRevenue,
  });
});

// GET /dashboard/recent-activity
router.get("/recent-activity", requireAuth, async (req, res) => {
  const bookings = await db.select({ b: bookingsTable })
    .from(bookingsTable)
    .orderBy(sql`${bookingsTable.createdAt} DESC`)
    .limit(20);

  const feed = bookings.map((row, i) => {
    const b = row.b;
    let type: string;
    let description: string;

    if (b.status === "checked_in") {
      type = "checkin";
      description = `Room ${b.roomId} check-in for booking #${b.id}`;
    } else if (b.status === "checked_out") {
      type = "checkout";
      description = `Room ${b.roomId} check-out for booking #${b.id}`;
    } else {
      type = "booking";
      description = `New booking #${b.id} for room ${b.roomId}`;
    }

    return {
      id: b.id + i * 1000,
      type,
      description,
      timestamp: b.createdAt.toISOString(),
      bookingId: b.id,
    };
  });

  res.json(feed);
});

export { router as dashboardRouter };
