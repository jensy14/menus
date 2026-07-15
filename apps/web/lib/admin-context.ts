import { botanaBrand } from "@menus/shared";
import { getAdminCookieHeader, getAdminSession } from "./admin-session";

export async function getAdminContext() {
  const session = await getAdminSession();

  if (!session) {
    return null;
  }

  const venueId = session.role === "super_admin" ? null : session.venueId ?? botanaBrand.venueId;
  const activeVenueId = venueId ?? botanaBrand.venueId;
  const cookieHeader = await getAdminCookieHeader();

  return {
    session,
    venueId,
    activeVenueId,
    cookieHeader
  };
}
