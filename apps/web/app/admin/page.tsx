import Link from "next/link";
import { redirect } from "next/navigation";
import { botanaBrand, getBotanaItemVisual } from "@menus/shared";
import { getAdminOverview, getQrLookup, getVenueMenu } from "../../lib/api";
import { getAdminCookieHeader, getAdminSession } from "../../lib/admin-session";

const code = botanaBrand.qrCode;

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/login");
  }

  const venueId = session.role === "owner" ? session.venueId ?? botanaBrand.venueId : botanaBrand.venueId;
  const cookieHeader = await getAdminCookieHeader();

  const overview = await getAdminOverview(venueId, { cookie: cookieHeader }).catch(() => null);
  const menu = await getVenueMenu(venueId, "popular").catch(() => null);
  const qr = await getQrLookup(code).catch(() => null);
  const displayMenuItems = menu?.items.map((item) => {
    const visual = getBotanaItemVisual(item.name);

    return {
      ...item,
      name: visual.name
    };
  });

  const metrics = overview
    ? [
        { label: "Órdenes abiertas", value: `${overview.openOrders}` },
        { label: "Ventas de hoy", value: `$${overview.todaySales.toFixed(2)}` },
        { label: "Mesas activas", value: `${overview.activeTables}` },
        { label: "ETA promedio", value: `${overview.averagePrepMinutes}m` },
        { label: "Solicitudes", value: `${overview.openWaiterRequests}` }
      ]
    : [];

  const highlights = displayMenuItems
    ? [
        { label: "Plato más pedido", value: displayMenuItems[0]?.name ?? "Sin datos" },
        { label: "Plato con menos salida", value: displayMenuItems.at(-1)?.name ?? "Sin datos" },
        { label: "Top likes", value: displayMenuItems[0]?.name ?? "Sin datos" }
      ]
    : [];

  const recentOrders = overview
    ? [
        { table: qr?.table.label ?? "Mesa 12", item: displayMenuItems?.[0]?.name ?? "Empanada de Queso Fundido", qty: 2 },
        { table: "Mesa 07", item: "Empanada Criolla de Pollo", qty: 1 },
        { table: "Mesa 04", item: "Batida de Mango Botana", qty: 3 }
      ]
    : [];

  return (
    <main className="admin-shell">
      <section className="admin-hero">
        <div>
          <p className="eyebrow">Panel restaurante</p>
          <h1>{session.role === "super_admin" ? "Consola Super Admin" : botanaBrand.venueName}</h1>
          <p className="lede">
            Mesas, pedidos, cocina, meseros y métricas básicas en una vista limpia y rápida.
          </p>
          <div className="hero-actions">
            <span className="pill pill-soft small">{session.name}</span>
            <span className="pill small">{session.role === "super_admin" ? "Super Admin" : "Dueño"}</span>
          </div>
        </div>
        <div className="admin-actions">
          <Link className="primary" href={`/menu/${code}`}>
            Ver QR demo
          </Link>
          <Link className="secondary" href="/admin/kitchen">
            Abrir cocina
          </Link>
          <Link className="secondary" href="/api/auth/logout">
            Cerrar sesión
          </Link>
        </div>
      </section>

      <section className="stats">
        {metrics.map((item) => (
          <article key={item.label} className="stat-card">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </article>
        ))}
      </section>

      <section className="admin-grid">
        <article className="panel">
          <h2>{session.role === "super_admin" ? "Cobros y acceso SaaS" : "Pedidos recientes"}</h2>
          <ul className="list">
            {session.role === "super_admin" ? (
              <>
                <li>Restaurantes activos: {metrics[0]?.value ?? "0"}</li>
                <li>Food parks conectados: {metrics[2]?.value ?? "0"}</li>
                <li>Suscripciones listas para facturar.</li>
              </>
            ) : (
              recentOrders.map((order) => (
                <li key={`${order.table}-${order.item}`}>
                  {order.table} - {order.item} x{order.qty}
                </li>
              ))
            )}
          </ul>
        </article>
        <article className="panel">
          <h2>{session.role === "super_admin" ? "Tenants y suscripciones" : "Sentir de clientes"}</h2>
          <ul className="list">
            {session.role === "super_admin" ? (
              <>
                <li>Botana Group - plan activo</li>
                <li>Restaurant suite - configuración habilitada</li>
                <li>Acceso a paneles de restaurantes permitido</li>
              </>
            ) : (
              highlights.map((item) => (
                <li key={item.label}>
                  <strong>{item.label}:</strong> {item.value}
                </li>
              ))
            )}
          </ul>
        </article>
      </section>

      {session.role === "super_admin" ? (
        <section className="admin-grid">
          <article className="panel">
            <h2>Super Admin</h2>
            <p className="lede">Gestiona restaurantes, food parks, suscripciones y cobros desde una sola consola SaaS.</p>
          </article>
          <article className="panel">
            <h2>Acceso a paneles</h2>
            <p className="lede">Desde aquí podrás saltar al panel de cualquier restaurante cuando conectemos la lista dinámica.</p>
          </article>
        </section>
      ) : (
        <section className="admin-grid">
          <article className="panel">
            <h2>Operación del restaurante</h2>
            <p className="lede">Mesas, áreas, menú, meseros, cocina y métricas básicas para el día a día.</p>
          </article>
          <article className="panel">
            <h2>Estado del cliente</h2>
            <p className="lede">Likes, solicitudes al mesero y tiempos estimados visibles desde la misma pantalla.</p>
          </article>
        </section>
      )}
    </main>
  );
}
