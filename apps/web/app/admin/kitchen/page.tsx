import Link from "next/link";
import { KitchenBoard } from "../../../components/kitchen-board";
import { getKitchenBoard } from "../../../lib/api";

const venueId = "venue_sunset_kitchen";

export default async function KitchenPage() {
  const initialBoard = await getKitchenBoard(venueId).catch(() => null);

  return (
    <main className="admin-shell">
      <section className="admin-hero">
        <div>
          <p className="eyebrow">Operación</p>
          <h1>Panel de cocina</h1>
          <p className="lede">
            Este tablero controla la cola de pedidos y las solicitudes de servicio con una vista
            clara, rápida y pensada para staff.
          </p>
        </div>
        <div className="admin-actions">
          <Link className="primary" href="/admin">
            Volver al dashboard
          </Link>
        </div>
      </section>

      <KitchenBoard venueId={venueId} initialBoard={initialBoard} />
    </main>
  );
}
