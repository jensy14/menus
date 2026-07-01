import { redirect } from "next/navigation";
import { getVenueBrand } from "@menus/shared";
import { AdminDashboard } from "../../components/admin-dashboard";
import { AdminShell } from "../../components/admin-shell";
import {
  getAdminAreas,
  getAdminMenu,
  getAdminOverview,
  getAdminTables,
  getAdminTeam,
  getKitchenBoard
} from "../../lib/api";
import { getAdminContext } from "../../lib/admin-context";

export default async function AdminPage() {
  const context = await getAdminContext();
  if (!context) {
    redirect("/login");
  }

  const { session, venueId, activeVenueId, cookieHeader } = context;

  const [overview, menu, areas, tables, kitchen, team] = await Promise.all([
    getAdminOverview(activeVenueId, { cookie: cookieHeader }).catch(() => null),
    getAdminMenu(activeVenueId, { cookie: cookieHeader }).catch(() => null),
    getAdminAreas(activeVenueId, { cookie: cookieHeader }).catch(() => null),
    getAdminTables(activeVenueId, { cookie: cookieHeader }).catch(() => null),
    getKitchenBoard(activeVenueId, { cookie: cookieHeader }).catch(() => null),
    getAdminTeam(session.role === "super_admin" ? undefined : activeVenueId, { cookie: cookieHeader }).catch(() => null)
  ]);

  return (
    <AdminShell
      session={session}
      restaurantName={session.role === "super_admin" ? getVenueBrand(null).name : getVenueBrand(activeVenueId).name}
      brandVenueId={venueId}
      activeSection="overview"
      eyebrow="Overview / Control central"
      title="Dashboard administrativo"
      subtitle="Vista central para monitorear operación, catálogo y equipo con una lectura rápida y limpia."
    >
      <AdminDashboard overview={overview} menu={menu} areas={areas} tables={tables} kitchen={kitchen} team={team} />
    </AdminShell>
  );
}
