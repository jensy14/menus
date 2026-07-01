import { redirect } from "next/navigation";
import { getVenueBrand } from "@menus/shared";
import { AdminOperationsPanel } from "../../../components/admin-operations-panel";
import { AdminShell } from "../../../components/admin-shell";
import { getKitchenBoard } from "../../../lib/api";
import { getAdminContext } from "../../../lib/admin-context";

export default async function AdminOperationsPage() {
  const context = await getAdminContext();
  if (!context) {
    redirect("/login");
  }

  const { session, venueId, activeVenueId, cookieHeader } = context;
  const kitchen = await getKitchenBoard(activeVenueId, { cookie: cookieHeader }).catch(() => null);

  return (
    <AdminShell
      session={session}
      restaurantName={session.role === "super_admin" ? getVenueBrand(null).name : getVenueBrand(activeVenueId).name}
      brandVenueId={venueId}
      activeSection="operations"
      eyebrow="Operación / Cocina"
      title="Pedidos y solicitudes"
      subtitle="Cola de cocina, solicitudes al mesero y tiempos estimados desde una vista propia."
    >
      <AdminOperationsPanel venueId={activeVenueId} kitchen={kitchen} />
    </AdminShell>
  );
}
