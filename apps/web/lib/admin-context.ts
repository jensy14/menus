import { botanaBrand } from "@menus/shared";
import { getAdminCookieHeader, getAdminSession } from "./admin-session";

export async function getAdminContext() {
  const session = await getAdminSession();

  if (!session) {
    return null;
  }

  const venueId = session.role === "owner" ? session.venueId ?? botanaBrand.venueId : null;
  const activeVenueId = venueId ?? botanaBrand.venueId;
  const cookieHeader = await getAdminCookieHeader();

  return {
    session,
    venueId,
    activeVenueId,
    cookieHeader
  };
}
