import { redirect } from "next/navigation";
import { AdminOperationsPanel } from "../../../components/admin-operations-panel";
import { getKitchenBoard } from "../../../lib/api";
import { getAdminContext } from "../../../lib/admin-context";

export default async function AdminOperationsPage() {
  const context = await getAdminContext();
  if (!context) {
    redirect("/login");
  }

  const { activeVenueId, cookieHeader } = context;
  const kitchen = await getKitchenBoard(activeVenueId, { cookie: cookieHeader }).catch(() => null);

  return <AdminOperationsPanel venueId={activeVenueId} kitchen={kitchen} />;
}
