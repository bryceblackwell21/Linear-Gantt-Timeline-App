import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-dev-secret-change-me";
const COOKIE_NAME = "timeline_session";
const SESSION_TTL = 60 * 60 * 24; // 24 hours

export function verifyPassword(password: string): boolean {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) return false;
  return password === adminPassword;
}

export function createSessionToken(): string {
  return jwt.sign({ role: "admin", iat: Math.floor(Date.now() / 1000) }, JWT_SECRET, {
    expiresIn: SESSION_TTL,
  });
}

export function verifySessionToken(token: string): boolean {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    return decoded.role === "admin";
  } catch {
    return false;
  }
}

export function isAdmin(): boolean {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return false;
    return verifySessionToken(token);
  } catch {
    return false;
  }
}

export { COOKIE_NAME, SESSION_TTL };
