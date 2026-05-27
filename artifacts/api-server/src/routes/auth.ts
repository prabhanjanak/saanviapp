import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, makeToken } from "../lib/auth";
import crypto from "crypto";

const router = Router();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "saanvi_salt").digest("hex");
}

// POST /auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Username and password required" });
    return;
  }

  // Support username login: if no @ in input treat as username@saanviresorts.com
  const lookupEmail = email.includes("@") ? email : `${email.toLowerCase()}@saanviresorts.com`;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, lookupEmail)).limit(1);

  if (!user || user.passwordHash !== hashPassword(password)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  if (!user.isActive) {
    res.status(403).json({ error: "Account disabled" });
    return;
  }

  // Update last login
  await db.update(usersTable).set({ lastLogin: new Date() }).where(eq(usersTable.id, user.id));

  const token = makeToken(user.id, user.email, user.role);
  const { passwordHash: _, ...safeUser } = user;

  res.json({
    user: {
      ...safeUser,
      createdAt: safeUser.createdAt.toISOString(),
      lastLogin: safeUser.lastLogin?.toISOString() ?? null,
    },
    token,
  });
});

// POST /auth/logout
router.post("/logout", (req, res) => {
  res.json({ message: "Logged out" });
});

// GET /auth/me
router.get("/me", requireAuth, async (req, res) => {
  if (!req.user) { res.status(401).json({ error: "Unauthorized" }); return; }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user.id)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const { passwordHash: _, ...safeUser } = user;
  res.json({
    ...safeUser,
    createdAt: safeUser.createdAt.toISOString(),
    lastLogin: safeUser.lastLogin?.toISOString() ?? null,
  });
});

export { router as authRouter, hashPassword };
