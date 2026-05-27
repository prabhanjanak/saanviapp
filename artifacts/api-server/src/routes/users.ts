import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { hashPassword } from "./auth";

const router = Router();

function serializeUser(user: typeof usersTable.$inferSelect) {
  const { passwordHash: _, ...safe } = user;
  return {
    ...safe,
    createdAt: safe.createdAt.toISOString(),
    lastLogin: safe.lastLogin?.toISOString() ?? null,
  };
}

// GET /users
router.get("/", requireAuth, requireRole("admin", "management"), async (req, res) => {
  const users = await db.select().from(usersTable).orderBy(usersTable.createdAt);
  res.json(users.map(serializeUser));
});

// POST /users
router.post("/", requireAuth, requireRole("admin"), async (req, res) => {
  const { name, email, password, role, phone } = req.body;
  if (!name || !email || !password || !role) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing) { res.status(409).json({ error: "Email already exists" }); return; }

  const [user] = await db.insert(usersTable).values({
    name, email, passwordHash: hashPassword(password), role, phone,
  }).returning();

  res.status(201).json(serializeUser(user!));
});

// GET /users/:id
router.get("/:id", requireAuth, requireRole("admin", "management"), async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
  if (!user) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeUser(user));
});

// PATCH /users/:id
router.patch("/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  const { name, email, role, phone, isActive } = req.body;

  const [user] = await db.update(usersTable)
    .set({ ...(name && { name }), ...(email && { email }), ...(role && { role }), ...(phone !== undefined && { phone }), ...(isActive !== undefined && { isActive }) })
    .where(eq(usersTable.id, id))
    .returning();

  if (!user) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeUser(user));
});

// DELETE /users/:id
router.delete("/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const id = parseInt(req.params.id!, 10);
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.status(204).send();
});

export { router as usersRouter };
