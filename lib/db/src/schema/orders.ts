import { pgTable, serial, integer, text, numeric, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { bookingsTable } from "./bookings";
import { menuItemsTable } from "./menu";

export const orderStatusEnum = pgEnum("order_status", ["pending", "preparing", "served", "cancelled"]);

export const foodOrdersTable = pgTable("food_orders", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull().references(() => bookingsTable.id),
  status: orderStatusEnum("status").notNull().default("pending"),
  remarks: text("remarks"),
  totalAmount: numeric("total_amount", { precision: 10, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const foodOrderItemsTable = pgTable("food_order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => foodOrdersTable.id),
  menuItemId: integer("menu_item_id").notNull().references(() => menuItemsTable.id),
  quantity: integer("quantity").notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertFoodOrderSchema = createInsertSchema(foodOrdersTable).omit({ id: true, createdAt: true, totalAmount: true });
export type InsertFoodOrder = z.infer<typeof insertFoodOrderSchema>;
export type FoodOrder = typeof foodOrdersTable.$inferSelect;

export const insertFoodOrderItemSchema = createInsertSchema(foodOrderItemsTable).omit({ id: true, createdAt: true });
export type InsertFoodOrderItem = z.infer<typeof insertFoodOrderItemSchema>;
export type FoodOrderItem = typeof foodOrderItemsTable.$inferSelect;
