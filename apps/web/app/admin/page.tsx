import { redirect } from "next/navigation";
import { AdminConsole } from "../../components/admin-console";
import {
  getAdminAreas,
  getAdminMenu,
  getAdminOverview,
  getAdminTables,
  getAdminTeam,
  getKitchenBoard
} from "../../lib/api";
import { getAdminCookieHeader, getAdminSession } from "../../lib/admin-session";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/login");
  }

  const fallbackVenueId = "venue_sunset_kitchen";
  const venueId = session.role === "owner" ? session.venueId ?? fallbackVenueId : fallbackVenueId;
  const cookieHeader = await getAdminCookieHeader();

  const [overview, menu, areas, tables, kitchen, team] = await Promise.all([
    getAdminOverview(venueId, { cookie: cookieHeader }).catch(() => null),
    getAdminMenu(venueId, { cookie: cookieHeader }).catch(() => null),
    getAdminAreas(venueId, { cookie: cookieHeader }).catch(() => null),
    getAdminTables(venueId, { cookie: cookieHeader }).catch(() => null),
    getKitchenBoard(venueId, { cookie: cookieHeader }).catch(() => null),
    getAdminTeam(session.role === "super_admin" ? undefined : venueId, { cookie: cookieHeader }).catch(() => null)
  ]);

  return (
    <AdminConsole
      session={session}
      restaurantName="Restaurante Demo"
      venueId={venueId}
      overview={overview}
      menu={menu}
      areas={areas}
      tables={tables}
      kitchen={kitchen}
      team={team}
    />
  );
}
