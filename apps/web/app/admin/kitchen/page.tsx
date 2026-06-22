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
  const refreshHref = `/admin/kitchen?refresh=${Date.now()}`;

  return (
    <main className="console-shell">
      <aside className="console-sidebar">
        <div className="console-brand">
          <img className="console-brand-mark" src={botanaBrand.assets.mark} alt="Botana" />
          <div>
            <p className="console-brand-kicker">Menus SaaS</p>
            <strong>Panel de cocina</strong>
          </div>
        </div>

        <nav className="console-nav" aria-label="Navegación de cocina">
          <a className="console-nav-link" href="/admin">
            Dashboard
          </a>
          <a className="console-nav-link" href="#kitchen-board">
            Tablero
          </a>
        </nav>

        <div className="console-sidebar-card">
          <span className="console-sidebar-label">Sesión</span>
          <strong>{session.name}</strong>
          <p>{session.role === "super_admin" ? "Super Admin" : "Dueño"}</p>
        </div>

        <div className="console-sidebar-actions">
          <Link className="console-button console-button-secondary" href="/admin">
            Volver al dashboard
          </Link>
          <Link className="console-button console-button-ghost" href="/api/auth/logout">
            Cerrar sesión
          </Link>
        </div>
      </aside>

      <section className="console-main">
        <header className="console-topbar">
          <div>
            <p className="console-kicker">Operación / Cocina</p>
            <h1>Pedidos y solicitudes en vivo</h1>
            <p className="console-subtitle">
              Cola de cocina, estados de pedidos y llamadas al mesero sincronizadas en tiempo real.
            </p>
          </div>

          <div className="console-topbar-actions">
            <Link className="console-button console-button-secondary" href={refreshHref}>
              Actualizar
            </Link>
          </div>
        </header>

        <div id="kitchen-board">
          <KitchenBoard venueId={venueId} initialBoard={initialBoard} />
        </div>
      </section>
    </main>
  );
}
