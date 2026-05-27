import { pgTable, serial, integer, date, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { roomsTable } from "./rooms";
import { guestsTable } from "./guests";

export const bookingStatusEnum = pgEnum("booking_status", ["pending", "confirmed", "checked_in", "checked_out", "cancelled"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pending", "partial", "paid"]);

export const bookingsTable = pgTable("bookings", {
  id: serial("id").primaryKey(),
  roomId: integer("room_id").notNull().references(() => roomsTable.id),
  guestId: integer("guest_id").notNull().references(() => guestsTable.id),
  checkIn: date("check_in").notNull(),
  checkOut: date("check_out").notNull(),
  numberOfGuests: integer("number_of_guests").notNull().default(1),
  status: bookingStatusEnum("status").notNull().default("confirmed"),
  paymentStatus: paymentStatusEnum("payment_status").notNull().default("pending"),
  specialRequests: text("special_requests"),
  remarks: text("remarks"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertBookingSchema = createInsertSchema(bookingsTable).omit({ id: true, createdAt: true });
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookingsTable.$inferSelect;
