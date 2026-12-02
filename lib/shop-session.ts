import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { RowDataPacket } from "mysql2";
import type { NextRequest, NextResponse } from "next/server";
import type { PoolConnection } from "mysql2/promise";
import { db } from "./mysql";

export const SESSION_COOKIE = "shopeasy_session";
const SESSION_LIFETIME_SECONDS = 60 * 60 * 24 * 30;

function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createShopSession(connection: PoolConnection, userId: number) {
  const token = randomBytes(32).toString("hex");
  await connection.execute(
    "INSERT INTO shop_sessions (token_hash, user_id, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND))",
    [hashSessionToken(token), userId, SESSION_LIFETIME_SECONDS],
  );
  return token;
}

export function setShopSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_LIFETIME_SECONDS,
  });
}

export async function getShopSession(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    return null;
  }

  const [rows] = await db.execute<Array<RowDataPacket & { id: number; name: string; email: string; role: "customer" | "admin" }>>(
    `SELECT users.id, users.name, users.email, users.role
     FROM shop_sessions
     INNER JOIN users ON users.id = shop_sessions.user_id
     WHERE shop_sessions.token_hash = ? AND shop_sessions.expires_at > UTC_TIMESTAMP()
     LIMIT 1`,
    [hashSessionToken(token)],
  );

  return rows[0] ?? null;
}

export async function deleteShopSession(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    await db.execute("DELETE FROM shop_sessions WHERE token_hash = ?", [hashSessionToken(token)]);
  }
}

export function clearShopSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  return origin !== null && origin === request.nextUrl.origin;
}
