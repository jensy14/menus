import { redirect } from "next/navigation";
import { getVenueBrand } from "@menus/shared";
import { AdminShell } from "../../../components/admin-shell";
import { AdminTeamPanel } from "../../../components/admin-team-panel";
import { getAdminTeam } from "../../../lib/api";
import { getAdminContext } from "../../../lib/admin-context";

export default async function AdminTeamPage() {
  const context = await getAdminContext();
  if (!context) {
    redirect("/login");
  }

  const { session, venueId, activeVenueId, cookieHeader } = context;
  const team = await getAdminTeam(session.role === "super_admin" ? undefined : activeVenueId, { cookie: cookieHeader }).catch(() => []);

  return (
    <AdminShell
      session={session}
      restaurantName={session.role === "super_admin" ? getVenueBrand(null).name : getVenueBrand(activeVenueId).name}
      brandVenueId={venueId}
      activeSection="team"
      eyebrow="Operación / Equipo"
      title="Usuarios y roles"
      subtitle="Crea usuarios, asigna roles y activa o desactiva accesos por panel."
    >
      <AdminTeamPanel venueId={activeVenueId} team={team ?? []} />
    </AdminShell>
  );
}
