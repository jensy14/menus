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

  const { session, venueId, cookieHeader } = context;
  const [areas, tables] = await Promise.all([
    getAdminAreas(venueId, { cookie: cookieHeader }).catch(() => []),
    getAdminTables(venueId, { cookie: cookieHeader }).catch(() => [])
  ]);

  return (
    <AdminShell
      session={session}
      restaurantName={getVenueBrand(venueId).name}
      brandVenueId={venueId}
      activeSection="spaces"
      eyebrow="Operación / Espacios"
      title="Áreas y mesas"
      subtitle="Salones, terrazas y códigos QR por mesa, sin mezclarlo con el resto del panel."
    >
      <AdminSpacesPanel venueId={venueId} areas={areas ?? []} tables={tables ?? []} />
    </AdminShell>
  );
}
