import { redirect } from "next/navigation";
import { AdminMenuPanel } from "../../../components/admin-menu-panel";
import { getAdminMenu } from "../../../lib/api";
import { getAdminContext } from "../../../lib/admin-context";

export default async function AdminMenuPage() {
  const context = await getAdminContext();
  if (!context) {
    redirect("/login");
  }

  const { session, activeVenueId, cookieHeader } = context;
  const menu = await getAdminMenu(activeVenueId, { cookie: cookieHeader }).catch(() => []);

  return <AdminMenuPanel venueId={activeVenueId} menu={menu ?? []} currentUserName={session.name} />;
}
