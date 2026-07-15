import { redirect } from "next/navigation";
import { AdminTeamPanel } from "../../../components/admin-team-panel";
import { getAdminTeam } from "../../../lib/api";
import { getAdminContext } from "../../../lib/admin-context";

export default async function AdminTeamPage() {
  const context = await getAdminContext();
  if (!context) {
    redirect("/login");
  }

  const { session, activeVenueId, cookieHeader } = context;
  const team = await getAdminTeam(session.role === "super_admin" ? undefined : activeVenueId, { cookie: cookieHeader }).catch(() => []);

  return <AdminTeamPanel venueId={activeVenueId} team={team ?? []} />;
}
