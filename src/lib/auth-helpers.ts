import { getCookie, setCookie, deleteCookie } from "@tanstack/react-start/server";
import crypto from "node:crypto";
import { query } from "./db-postgres";

export interface AuthenticatedContext {
  user: {
    id: string;
    email: string;
    role: string;
  };
  organizationId: string;
}

// Simple SHA-256 password hashing helper
export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Generate random session token
export function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// Authenticate current session request
export async function getAuthenticatedContext(): Promise<AuthenticatedContext | null> {
  try {
    const sessionToken = getCookie("session_token");

    if (!sessionToken) return null;

    // Check sessions table in PostgreSQL
    const sessionRes = await query(
      "SELECT s.user_id, s.expires_at, u.email, u.role FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.id = $1",
      [sessionToken],
    );

    if (sessionRes.rowCount === 0) { console.log("AUTHDBG no session row for token", sessionToken?.slice(0,8)); return null; }

    const session = sessionRes.rows[0];
    const expiresAt = new Date(session.expires_at);

    if (expiresAt.getTime() < Date.now()) {
      // Session expired, clean up
      await query("DELETE FROM sessions WHERE id = $1", [sessionToken]);
      return null;
    }

    // Get active user organization
    const orgRes = await query(
      "SELECT organization_id FROM user_organizations WHERE user_id = $1 LIMIT 1",
      [session.user_id],
    );

    const organizationId = (orgRes.rowCount ?? 0) > 0 ? orgRes.rows[0].organization_id : "";

    return {
      user: {
        id: session.user_id,
        email: session.email,
        role: session.role,
      },
      organizationId,
    };
  } catch (error) {
    console.error("Auth helper: failed to authenticate context:", error);
    return null;
  }
}

// Create new user session cookie
export async function createSession(userId: string): Promise<string> {
  const token = generateToken();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 days expiry

  // Insert session
  await query(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)",
    [token, userId, expiresAt],
  );

  // Set HTTP-only secure cookie
  setCookie("session_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30, // 30 days in seconds
    path: "/",
  });

  return token;
}

// Destroy session cookie
export async function destroySession(): Promise<void> {
  try {
    const sessionToken = getCookie("session_token");
    if (sessionToken) {
      await query("DELETE FROM sessions WHERE id = $1", [sessionToken]);
    }
  } catch {
    // Ignore
  }

  // Clear cookie
  deleteCookie("session_token");
}
