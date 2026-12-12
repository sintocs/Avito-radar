import { cookies } from "next/headers";
import type { AuthUser } from "../../lib/types";
import { getAuthSecret, isProduction } from "../config";
import { demoStore } from "../repositories/demo-store";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  verifySessionToken,
} from "./session-token";

export class UnauthorizedError extends Error {
  readonly code = "UNAUTHORIZED";

  constructor(message = "Требуется вход в аккаунт.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export interface SessionCookie {
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    sameSite: "lax";
    secure: boolean;
    path: string;
    maxAge: number;
  };
}

export function buildSessionCookie(user: AuthUser, now: Date = new Date()): SessionCookie {
  const { token } = createSessionToken({ id: user.id, email: user.email }, getAuthSecret(), now);
  return {
    name: SESSION_COOKIE_NAME,
    value: token,
    options: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction(),
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    },
  };
}

export function buildLogoutCookie(): SessionCookie {
  return {
    name: SESSION_COOKIE_NAME,
    value: "",
    options: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction(),
      path: "/",
      maxAge: 0,
    },
  };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const payload = verifySessionToken(token, getAuthSecret());
    if (!payload) return null;
    return await demoStore.getUserById(payload.userId);
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}
