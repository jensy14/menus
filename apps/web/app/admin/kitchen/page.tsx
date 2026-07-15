import { redirect } from "next/navigation";
import { KitchenBoard } from "../../../components/kitchen-board";
import { getKitchenBoard } from "../../../lib/api";
import { getAdminCookieHeader, getAdminSession } from "../../../lib/admin-session";

export default async function KitchenPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/login");
  }

  const fallbackVenueId = "venue_sunset_kitchen";
  const venueId = session.venueId ?? fallbackVenueId;
  const initialBoard = await getKitchenBoard(venueId, { cookie: await getAdminCookieHeader() }).catch(() => null);

  return (
    <div id="kitchen-board">
      <KitchenBoard venueId={venueId} initialBoard={initialBoard} />
    </div>
  );
}
