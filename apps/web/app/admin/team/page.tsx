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

  const { session, venueId, cookieHeader } = context;
  const team = await getAdminTeam(session.role === "super_admin" ? undefined : venueId, { cookie: cookieHeader }).catch(() => []);

  return (
    <AdminShell
      session={session}
      restaurantName={getVenueBrand(venueId).name}
      brandVenueId={venueId}
      activeSection="team"
      eyebrow="Operación / Equipo"
      title="Usuarios y roles"
      subtitle="Crea usuarios, asigna roles y activa o desactiva accesos por panel."
    >
      <AdminTeamPanel venueId={venueId} team={team ?? []} />
    </AdminShell>
  );
}
