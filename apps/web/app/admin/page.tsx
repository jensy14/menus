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

  const { session, venueId, cookieHeader } = context;

  const [overview, menu, areas, tables, kitchen, team] = await Promise.all([
    getAdminOverview(venueId, { cookie: cookieHeader }).catch(() => null),
    getAdminMenu(venueId, { cookie: cookieHeader }).catch(() => null),
    getAdminAreas(venueId, { cookie: cookieHeader }).catch(() => null),
    getAdminTables(venueId, { cookie: cookieHeader }).catch(() => null),
    getKitchenBoard(venueId, { cookie: cookieHeader }).catch(() => null),
    getAdminTeam(session.role === "super_admin" ? undefined : venueId, { cookie: cookieHeader }).catch(() => null)
  ]);

  return (
    <AdminShell
      session={session}
      restaurantName={getVenueBrand(venueId).name}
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
