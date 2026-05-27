import { type Request, type Response, type NextFunction } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: "admin" | "management" | "employee";
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const token = authHeader.substring(7);

  try {
    // Simple base64 token: userId:email:role
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const parts = decoded.split(":");
    if (parts.length < 3) throw new Error("Invalid token");

    const [idStr, email, role] = parts;
    const id = parseInt(idStr, 10);

    if (isNaN(id) || !email || !role) throw new Error("Invalid token");

    req.user = { id, email, name: "", role: role as AuthUser["role"] };
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
    return;
  }
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
}

export function makeToken(userId: number, email: string, role: string): string {
  return Buffer.from(`${userId}:${email}:${role}`).toString("base64");
}
