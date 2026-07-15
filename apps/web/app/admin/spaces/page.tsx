import { redirect } from "next/navigation";
import { AdminSpacesPanel } from "../../../components/admin-spaces-panel";
import { getAdminAreas, getAdminTables } from "../../../lib/api";
import { getAdminContext } from "../../../lib/admin-context";

export default async function AdminSpacesPage() {
  const context = await getAdminContext();
  if (!context) {
    redirect("/login");
  }

  const { activeVenueId, cookieHeader } = context;
  const [areas, tables] = await Promise.all([
    getAdminAreas(activeVenueId, { cookie: cookieHeader }).catch(() => []),
    getAdminTables(activeVenueId, { cookie: cookieHeader }).catch(() => [])
  ]);

  return <AdminSpacesPanel venueId={activeVenueId} areas={areas ?? []} tables={tables ?? []} />;
}
