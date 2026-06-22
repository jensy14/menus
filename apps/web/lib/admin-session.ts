import { cookies } from "next/headers";
import { adminAuthCookieName, verifyAdminSession } from "@menus/shared/admin-auth";

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(adminAuthCookieName)?.value;
  return verifyAdminSession(token);
}

export async function getAdminCookieHeader() {
  const cookieStore = await cookies();

  return cookieStore
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");
}
