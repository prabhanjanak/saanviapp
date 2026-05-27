import { Router } from "express";
import { db, menuCategoriesTable, menuItemsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";

const router = Router();

function serializeCat(c: typeof menuCategoriesTable.$inferSelect) {
  return { ...c, createdAt: c.createdAt.toISOString() };
}

function serializeItem(item: any) {
  return {
    ...item,
    price: parseFloat(item.price),
    createdAt: item.createdAt instanceof Date ? item.createdAt.toISOString() : item.createdAt,
    category: item.category ? serializeCat(item.category) : undefined,
  };
}

// GET /menu/categories
router.get("/categories", requireAuth, async (req, res) => {
  const cats = await db.select().from(menuCategoriesTable).orderBy(menuCategoriesTable.name);
  res.json(cats.map(serializeCat));
});

// POST /menu/categories
router.post("/categories", requireAuth, requireRole("admin", "management"), async (req, res) => {
  const { name, description } = req.body;
  if (!name) { res.status(400).json({ error: "Name required" }); return; }
  const [cat] = await db.insert(menuCategoriesTable).values({ name, description }).returning();
  res.status(201).json(serializeCat(cat!));
});

// PATCH /menu/categories/:id
router.patch("/categories/:id", requireAuth, requireRole("admin", "management"), async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const { name, description } = req.body;
  const [cat] = await db.update(menuCategoriesTable)
    .set({ ...(name && { name }), ...(description !== undefined && { description }) })
    .where(eq(menuCategoriesTable.id, id)).returning();
  if (!cat) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeCat(cat));
});

// DELETE /menu/categories/:id
router.delete("/categories/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  await db.delete(menuCategoriesTable).where(eq(menuCategoriesTable.id, id));
  res.status(204).send();
});

// GET /menu/items
router.get("/items", requireAuth, async (req, res) => {
  const { categoryId, available } = req.query;
  const rows = await db.select({ item: menuItemsTable, category: menuCategoriesTable })
    .from(menuItemsTable)
    .leftJoin(menuCategoriesTable, eq(menuItemsTable.categoryId, menuCategoriesTable.id))
    .orderBy(menuItemsTable.name);

  let results = rows.map(r => ({ ...r.item, category: r.category }));
  if (categoryId) results = results.filter(i => i.categoryId === parseInt(categoryId as string, 10));
  if (available !== undefined) results = results.filter(i => i.isAvailable === (available === "true"));

  res.json(results.map(serializeItem));
});

// POST /menu/items
router.post("/items", requireAuth, requireRole("admin", "management"), async (req, res) => {
  const { categoryId, name, price, isVeg, isAvailable, description } = req.body;
  if (!categoryId || !name || price === undefined) { res.status(400).json({ error: "Missing required fields" }); return; }
  const [item] = await db.insert(menuItemsTable).values({
    categoryId, name, price: price.toString(), isVeg: isVeg ?? true, isAvailable: isAvailable ?? true, description,
  }).returning();

  const [row] = await db.select({ item: menuItemsTable, category: menuCategoriesTable })
    .from(menuItemsTable)
    .leftJoin(menuCategoriesTable, eq(menuItemsTable.categoryId, menuCategoriesTable.id))
    .where(eq(menuItemsTable.id, item!.id));

  res.status(201).json(serializeItem({ ...row!.item, category: row!.category }));
});

// PATCH /menu/items/:id
router.patch("/items/:id", requireAuth, requireRole("admin", "management"), async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const { categoryId, name, price, isVeg, isAvailable, description } = req.body;
  const [item] = await db.update(menuItemsTable).set({
    ...(categoryId !== undefined && { categoryId }), ...(name && { name }),
    ...(price !== undefined && { price: price.toString() }), ...(isVeg !== undefined && { isVeg }),
    ...(isAvailable !== undefined && { isAvailable }), ...(description !== undefined && { description }),
  }).where(eq(menuItemsTable.id, id)).returning();

  if (!item) { res.status(404).json({ error: "Not found" }); return; }
  const [row] = await db.select({ item: menuItemsTable, category: menuCategoriesTable })
    .from(menuItemsTable)
    .leftJoin(menuCategoriesTable, eq(menuItemsTable.categoryId, menuCategoriesTable.id))
    .where(eq(menuItemsTable.id, id));
  res.json(serializeItem({ ...row!.item, category: row!.category }));
});

// DELETE /menu/items/:id
router.delete("/items/:id", requireAuth, requireRole("admin", "management"), async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  await db.delete(menuItemsTable).where(eq(menuItemsTable.id, id));
  res.status(204).send();
});

export { router as menuRouter };
