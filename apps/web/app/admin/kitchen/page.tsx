import Link from "next/link";
import { redirect } from "next/navigation";
import { botanaBrand } from "@menus/shared";
import { KitchenBoard } from "../../../components/kitchen-board";
import { getKitchenBoard } from "../../../lib/api";
import { getAdminCookieHeader, getAdminSession } from "../../../lib/admin-session";

export default async function KitchenPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/login");
  }

  const venueId = session.role === "owner" ? session.venueId ?? botanaBrand.venueId : botanaBrand.venueId;
  const initialBoard = await getKitchenBoard(venueId, { cookie: await getAdminCookieHeader() }).catch(() => null);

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
          <div className="hero-actions">
            <span className="pill pill-soft small">{session.name}</span>
            <span className="pill small">{session.role === "super_admin" ? "Super Admin" : "Dueño"}</span>
          </div>
        </div>
        <div className="admin-actions">
          <Link className="primary" href="/admin">
            Volver al dashboard
          </Link>
          <Link className="secondary" href="/api/auth/logout">
            Cerrar sesión
          </Link>
        </div>
      </section>

      <KitchenBoard venueId={venueId} initialBoard={initialBoard} />
    </main>
  );
}
