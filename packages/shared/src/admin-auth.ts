import crypto from "node:crypto";

export type AdminRole = "super_admin" | "owner";

export const adminAuthCookieName = "menus_admin_session";
const adminAuthSecret = process.env.MENUS_ADMIN_AUTH_SECRET ?? "menus-admin-dev-secret";
const sessionTtlSeconds = 60 * 60 * 12;

export type AdminLoginAccount = {
  email: string;
  password: string;
  passwordHash: string;
  name: string;
  role: AdminRole;
  venueId: string | null;
};

export type AdminSessionAccount = Pick<AdminLoginAccount, "email" | "name" | "role" | "venueId">;

export type AdminSession = {
  email: string;
  name: string;
  role: AdminRole;
  venueId: string | null;
  issuedAt: number;
  expiresAt: number;
};

export const demoAdminAccounts: Array<AdminLoginAccount> = [
  {
    email: "admin@menus.local",
    password: "MenusPlatform123!",
    passwordHash: "menus-admin-salt-platform-1:8c3dc112128c47d1d3105e77d7d2586718b3993510ed0c942d88282bba32c4f5205efd61bc37db597b1e35826148eade16d91c7d04a50eccab0572b5df0793a8",
    name: "Super Admin Menus",
    role: "super_admin",
    venueId: null
  },
  {
    email: "owner@botana.local",
    password: "BotanaOwner123!",
    passwordHash: "menus-admin-salt-2:7ba6bd20e12d8c16a7e4456e3a0e19f50cc0d157f9cd49fc94c8ceef4258a3bb35bdefb20db9ef69e5b6b0f1fbc0409a1345fcee498528a0be871c47d9ddd37d",
    name: "Dueño Botana",
    role: "owner",
    venueId: "venue_sunset_kitchen"
  },
  {
    email: "owner@mar360.local",
    password: "Mar360Owner123!",
    passwordHash: hashAdminPassword("Mar360Owner123!", "menus-admin-salt-3"),
    name: "Dueño Mar y Fuego",
    role: "owner",
    venueId: "venue_mar_y_fuego"
  }
];

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function base64UrlEncode(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function base64UrlDecode(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signPayload(payload: string) {
  return crypto.createHmac("sha256", adminAuthSecret).update(payload).digest("base64url");
}

function safeJsonParse(value: string) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export function hashAdminPassword(password: string, salt = crypto.randomBytes(16).toString("hex")) {
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyAdminPassword(password: string, passwordHash: string) {
  const [salt, expectedHash] = passwordHash.split(":");
  if (!salt || !expectedHash) {
    return false;
  }

  const actualHash = crypto.scryptSync(password, salt, 64).toString("hex");
  const expectedBuffer = Buffer.from(expectedHash, "hex");
  const actualBuffer = Buffer.from(actualHash, "hex");

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

export function findDemoAdminAccount(email: string, password: string) {
  const normalizedEmail = normalizeEmail(email);

  return (
    demoAdminAccounts.find(
      (account) => normalizeEmail(account.email) === normalizedEmail && account.password === password
    ) ?? null
  );
}

export function createAdminSession(account: AdminSessionAccount): string {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + sessionTtlSeconds * 1000;
  const payload: AdminSession = {
    email: account.email,
    name: account.name,
    role: account.role,
    venueId: account.venueId,
    issuedAt,
    expiresAt
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const signature = signPayload(encoded);

  return `${encoded}.${signature}`;
}

export function verifyAdminSession(token: string | null | undefined): AdminSession | null {
  if (!token) {
    return null;
  }

  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) {
    return null;
  }

  const expectedSignature = signPayload(encoded);
  const expectedBuffer = Buffer.from(expectedSignature);
  const actualBuffer = Buffer.from(signature);

  if (expectedBuffer.length !== actualBuffer.length) {
    return null;
  }

  if (!crypto.timingSafeEqual(expectedBuffer, actualBuffer)) {
    return null;
  }

  const payload = safeJsonParse(base64UrlDecode(encoded));
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const session = payload as Partial<AdminSession>;
  if (
    typeof session.email !== "string" ||
    typeof session.name !== "string" ||
    (session.role !== "super_admin" && session.role !== "owner") ||
    typeof session.issuedAt !== "number" ||
    typeof session.expiresAt !== "number"
  ) {
    return null;
  }

  if (session.expiresAt < Date.now()) {
    return null;
  }

  return {
    email: session.email,
    name: session.name,
    role: session.role,
    venueId: typeof session.venueId === "string" ? session.venueId : null,
    issuedAt: session.issuedAt,
    expiresAt: session.expiresAt
  };
}

export function buildAdminCookieValue(token: string) {
  const parts = [
    `${adminAuthCookieName}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${sessionTtlSeconds}`
  ];

  if (process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }

  return parts.join("; ");
}

export function buildExpiredAdminCookie() {
  const parts = [
    `${adminAuthCookieName}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0"
  ];

  if (process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }

  return parts.join("; ");
}
