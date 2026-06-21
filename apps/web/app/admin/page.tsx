import Link from "next/link";
import { getAdminOverview, getQrLookup, getVenueMenu } from "../../lib/api";

const venueId = "venue_sunset_kitchen";
const code = "qr-sunset-12";

export default async function AdminPage() {
  const overview = await getAdminOverview(venueId).catch(() => null);
  const menu = await getVenueMenu(venueId, "popular").catch(() => null);
  const qr = await getQrLookup(code).catch(() => null);

  const metrics = overview
    ? [
        { label: "Órdenes abiertas", value: `${overview.openOrders}` },
        { label: "Ventas de hoy", value: `$${overview.todaySales.toFixed(2)}` },
        { label: "Mesas activas", value: `${overview.activeTables}` },
        { label: "ETA promedio", value: `${overview.averagePrepMinutes}m` },
        { label: "Solicitudes", value: `${overview.openWaiterRequests}` }
      ]
    : [];

  const highlights = menu
    ? [
        { label: "Plato más pedido", value: menu.items[0]?.name ?? "Sin datos" },
        { label: "Plato con menos salida", value: menu.items.at(-1)?.name ?? "Sin datos" },
        { label: "Top likes", value: menu.items[0]?.name ?? "Sin datos" }
      ]
    : [];

  const recentOrders = overview
    ? [
        { table: qr?.table.label ?? "Mesa 12", item: menu?.items[0]?.name ?? "Pasta Trufada", qty: 2 },
        { table: "Mesa 07", item: "Smash Burger", qty: 1 },
        { table: "Mesa 04", item: "Mojito de Mango", qty: 3 }
      ]
    : [];

  return (
    <main className="admin-shell">
      <section className="admin-hero">
        <div>
          <p className="eyebrow">Panel restaurante</p>
          <h1>Control operativo en tiempo real</h1>
          <p className="lede">
            Mesas, pedidos, cocina, meseros y métricas básicas en una vista limpia y rápida.
          </p>
        </div>
        <div className="admin-actions">
          <Link className="primary" href={`/menu/${code}`}>
            Ver QR demo
          </Link>
          <Link className="secondary" href="/admin/kitchen">
            Abrir cocina
          </Link>
          <button className="secondary">Gestionar menú</button>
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
          <h2>Pedidos recientes</h2>
          <ul className="list">
            {recentOrders.map((order) => (
              <li key={`${order.table}-${order.item}`}>
                {order.table} - {order.item} x{order.qty}
              </li>
            ))}
          </ul>
        </article>
        <article className="panel">
          <h2>Sentir de clientes</h2>
          <ul className="list">
            {highlights.map((item) => (
              <li key={item.label}>
                <strong>{item.label}:</strong> {item.value}
              </li>
            ))}
          </ul>
        </article>
      </section>
    </main>
  );
}
