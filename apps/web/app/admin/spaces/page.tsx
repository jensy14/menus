import { redirect } from "next/navigation";
import { getVenueBrand } from "@menus/shared";
import { AdminShell } from "../../../components/admin-shell";
import { AdminSpacesPanel } from "../../../components/admin-spaces-panel";
import { getAdminAreas, getAdminTables } from "../../../lib/api";
import { getAdminContext } from "../../../lib/admin-context";

export default async function AdminSpacesPage() {
  const context = await getAdminContext();
  if (!context) {
    redirect("/login");
  }

  const { session, venueId, activeVenueId, cookieHeader } = context;
  const [areas, tables] = await Promise.all([
    getAdminAreas(activeVenueId, { cookie: cookieHeader }).catch(() => []),
    getAdminTables(activeVenueId, { cookie: cookieHeader }).catch(() => [])
  ]);

  return (
    <AdminShell
      session={session}
      restaurantName={session.role === "super_admin" ? getVenueBrand(null).name : getVenueBrand(activeVenueId).name}
      brandVenueId={venueId}
      activeSection="spaces"
      eyebrow="Operación / Espacios"
      title="Áreas y mesas"
      subtitle="Salones, terrazas y códigos QR por mesa, sin mezclarlo con el resto del panel."
    >
      <AdminSpacesPanel venueId={activeVenueId} areas={areas ?? []} tables={tables ?? []} />
    </AdminShell>
  );
}
