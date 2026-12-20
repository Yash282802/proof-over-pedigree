import { sha256Hex } from "./crypto";
import type { PortalRole, UserAccount } from "./types";

type GlobalWithUsers = typeof globalThis & { __popUsers?: Map<string, { account: UserAccount; email: string; passwordHash: string }> };

function store() {
  const g = globalThis as GlobalWithUsers;
  if (!g.__popUsers) g.__popUsers = new Map();
  return g.__popUsers;
}

async function hashPassword(email: string, password: string) {
  return sha256Hex(`pop-demo-salt|${email.trim().toLowerCase()}|${password}`);
}

export async function registerApiUser(email: string, password: string, role: PortalRole) {
  const clean = email.trim().toLowerCase();
  if (!clean || !password) return undefined;
  const existing = [...store().values()].find(u => u.email === clean);
  if (existing) return undefined;
  const account: UserAccount = { id: `user/${Date.now().toString(36)}`, email: clean, role, status: "active", createdAt: new Date().toISOString() };
  store().set(account.id, { account, email: clean, passwordHash: await hashPassword(clean, password) });
  return account;
}

export async function loginApiUser(email: string, password: string) {
  const clean = email.trim().toLowerCase();
  const found = [...store().values()].find(u => u.email === clean);
  if (!found || found.account.status !== "active") return undefined;
  if (found.passwordHash !== await hashPassword(clean, password)) return undefined;
  return found.account;
}

export function getApiUser(id: string | undefined) {
  if (!id) return undefined;
  return store().get(id)?.account;
}
