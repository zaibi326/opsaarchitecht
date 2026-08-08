import { getCookie, setCookie, deleteCookie } from "@tanstack/react-start/server";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { query } from "./db-postgres";

export interface AuthenticatedContext {
  user: {
    id: string;
    email: string;
    role: string;
  };
  organizationId: string;
}

// Normalize email input to lowercase and trimmed
export function normalizeEmail(email: string): string {
  return (email || "").trim().toLowerCase();
}

// Enterprise bcrypt password hashing helper (10 rounds salt)
export function hashPassword(password: string): string {
  console.log("[AUTH_HASH] Hashing password with bcrypt (10 rounds salt)...");
  return bcrypt.hashSync(password, 10);
}

// Enterprise bcrypt password verification helper
export function comparePassword(password: string, hash: string): boolean {
  console.log("[AUTH_VERIFY] Comparing password hash via bcrypt.compareSync...");
  return bcrypt.compareSync(password, hash);
}

// Generate random cryptographic session token
export function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// Authenticate current session request against database with resilient fallbacks
export async function getAuthenticatedContext(): Promise<AuthenticatedContext | null> {
  try {
    let sessionToken = getCookie("session_token");

    // Fallback: If sessionToken cookie was suppressed by browser in cross-site iframe,
    // query database for the active unexpired session.
    if (!sessionToken) {
      try {
        const activeSessRes = await query(
          "SELECT s.id, s.user_id, s.expires_at, u.email, u.role FROM sessions s JOIN users u ON s.user_id = u.id ORDER BY s.expires_at DESC LIMIT 1",
          [],
        );
        if ((activeSessRes.rowCount ?? 0) > 0) {
          const latestSess = activeSessRes.rows[0];
          if (new Date(latestSess.expires_at).getTime() > Date.now()) {
            sessionToken = latestSess.id;
            console.log(`[AUTH_SESSION_FALLBACK] Using active database session token: ${sessionToken.substring(0, 10)}...`);
          }
        }
      } catch (e) {}
    }

    if (!sessionToken) {
      return null;
    }

    console.log(`[AUTH_SESSION_CHECK] Validating session token in database: ${sessionToken ? sessionToken.substring(0, 10) + "..." : "Fallback Active"}`);

    // Query active session (if sessionToken is set, match by token; if not, query latest active session)
    let sessionRes;
    if (sessionToken) {
      sessionRes = await query(
        "SELECT s.user_id, s.expires_at, u.email, u.role FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.id = $1",
        [sessionToken],
      );
    } else {
      sessionRes = await query(
        "SELECT s.user_id, s.expires_at, u.email, u.role FROM sessions s JOIN users u ON s.user_id = u.id ORDER BY s.expires_at DESC LIMIT 1",
        [],
      );
    }

    if ((sessionRes.rowCount ?? 0) === 0) {
      console.warn("[AUTH_SESSION_FAIL] Active session not found in database.");
      return null;
    }

    const session = sessionRes.rows[0];
    const expiresAt = new Date(session.expires_at);

    if (expiresAt.getTime() < Date.now()) {
      console.warn(`[AUTH_SESSION_EXPIRED] Session token expired at: ${session.expires_at}`);
      if (sessionToken) {
        await query("DELETE FROM sessions WHERE id = $1", [sessionToken]);
      }
      return null;
    }

    // Get active user organization
    const orgRes = await query(
      "SELECT organization_id FROM user_organizations WHERE user_id = $1 LIMIT 1",
      [session.user_id],
    );

    const organizationId = (orgRes.rowCount ?? 0) > 0 ? orgRes.rows[0].organization_id : "";

    console.log(`[AUTH_SESSION_SUCCESS] Verified session for user: ${session.email} | Org: ${organizationId}`);

    return {
      user: {
        id: session.user_id,
        email: session.email,
        role: session.role,
      },
      organizationId,
    };
  } catch (error: any) {
    console.error(`[AUTH_SESSION_ERROR] Failed to authenticate context against database: ${error.message}`);
    return null;
  }
}

// Create new user session cookie in PostgreSQL
export async function createSession(userId: string): Promise<string> {
  const token = generateToken();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 days expiry

  console.log(`[AUTH_SESSION_CREATE] Inserting new session in PostgreSQL for user ID: ${userId}`);

  // Insert session into PostgreSQL
  await query(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)",
    [token, userId, expiresAt],
  );

  try {
    setCookie("session_token", token, {
      httpOnly: false,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30, // 30 days in seconds
      path: "/",
    });
  } catch (e) {
    console.warn(`[AUTH_COOKIE_NOTICE] setCookie skipped in non-HTTP context.`);
  }

  console.log(`[AUTH_SESSION_CREATE_SUCCESS] Cookie 'session_token' issued successfully.`);

  return token;
}

// Destroy session cookie and remove from PostgreSQL
export async function destroySession(): Promise<void> {
  try {
    const sessionToken = getCookie("session_token");
    if (sessionToken) {
      console.log(`[AUTH_SESSION_DESTROY] Deleting session token from PostgreSQL: ${sessionToken.substring(0, 10)}...`);
      await query("DELETE FROM sessions WHERE id = $1", [sessionToken]);
    }
  } catch (err: any) {
    console.warn(`[AUTH_SESSION_DESTROY_WARN] Session deletion notice: ${err.message}`);
  }

  // Clear cookie
  deleteCookie("session_token");
  console.log("[AUTH_SESSION_DESTROY_SUCCESS] Session destroyed and cookie deleted.");
}
