import Link from "next/link";
import type {
  AdminArea,
  AdminMenuCategory,
  AdminOverviewResponse,
  AdminTable,
  AdminTeamMember,
  KitchenBoardResponse
} from "../lib/api";

type AdminDashboardProps = {
  overview: AdminOverviewResponse | null;
  menu: AdminMenuCategory[] | null;
  areas: AdminArea[] | null;
  tables: AdminTable[] | null;
  kitchen: KitchenBoardResponse | null;
  team: AdminTeamMember[] | null;
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(value);
}

export function AdminDashboard({ overview, menu, areas, tables, kitchen, team }: AdminDashboardProps) {
  const categories = menu ?? [];
  const currentAreas = areas ?? [];
  const currentTables = tables ?? [];
  const currentTeam = team ?? [];
  const menuItems = categories.flatMap((category) =>
    category.items.map((item) => ({
      ...item,
      categoryName: category.name
    }))
  );
  const topLiked = [...menuItems].sort((left, right) => right.likes - left.likes).slice(0, 3);
  const topSold = [...menuItems].sort((left, right) => right.ordersCount - left.ordersCount).slice(0, 3);
  const lowSold = [...menuItems].sort((left, right) => left.ordersCount - right.ordersCount).slice(0, 3);

  const summaryCards = [
    { label: "Órdenes abiertas", value: overview?.openOrders ?? 0 },
    { label: "Ventas de hoy", value: overview ? formatMoney(overview.todaySales) : formatMoney(0) },
    { label: "Mesas activas", value: overview?.activeTables ?? 0 },
    { label: "ETA promedio", value: `${overview?.averagePrepMinutes ?? 0} min` },
    { label: "Likes", value: overview?.likesCount ?? 0 },
    { label: "Solicitudes", value: overview?.openWaiterRequests ?? 0 }
  ];

  const quickLinks = [
    { href: "/admin/menu", title: "Menú", body: `${categories.length} categorías cargadas.` },
    { href: "/admin/spaces", title: "Áreas y mesas", body: `${currentAreas.length} áreas y ${currentTables.length} mesas.` },
    { href: "/admin/operations", title: "Operación", body: `${kitchen?.summary.totalActive ?? 0} órdenes activas en cocina.` },
    { href: "/admin/team", title: "Equipo", body: `${currentTeam.length} usuarios del panel.` }
  ];

  return (
    <div className="admin-content">
      <section className="admin-section">
        <div className="admin-section-head">
          <div>
            <p className="admin-section-kicker">Resumen</p>
            <h2>Operación del día</h2>
          </div>
          <span className="admin-status-chip">Listo para operar</span>
        </div>

        <div className="admin-summary-grid">
          {summaryCards.map((card) => (
            <article key={card.label} className="admin-summary-card">
              <span>{card.label}</span>
              <strong>{card.value}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="admin-section">
        <div className="admin-section-head">
          <div>
            <p className="admin-section-kicker">Accesos</p>
            <h2>Vistas del panel</h2>
          </div>
        </div>

        <div className="admin-link-grid">
          {quickLinks.map((item) => (
            <Link key={item.href} href={item.href} className="admin-link-card">
              <strong>{item.title}</strong>
              <p>{item.body}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="admin-section admin-dual-grid">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Menú</p>
              <h3>Categorías activas</h3>
            </div>
            <span className="admin-mini-chip">{categories.length}</span>
          </div>
          <ul className="admin-list">
            {categories.length === 0 ? (
              <li className="admin-empty-inline">Todavía no hay categorías cargadas.</li>
            ) : (
              categories.slice(0, 4).map((category) => (
                <li key={category.id} className="admin-list-item">
                  <div>
                    <strong>
                      {category.emoji ?? "•"} {category.name}
                    </strong>
                    <p>{category.items.length} platos · {category.active ? "activa" : "inactiva"}</p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </article>

        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Equipo</p>
              <h3>Usuarios del panel</h3>
            </div>
            <span className="admin-mini-chip">{currentTeam.length}</span>
          </div>
          <ul className="admin-list">
            {currentTeam.length === 0 ? (
              <li className="admin-empty-inline">Sin usuarios creados todavía.</li>
            ) : (
              currentTeam.slice(0, 4).map((member) => (
                <li key={member.id} className="admin-list-item">
                  <div>
                    <strong>{member.name}</strong>
                    <p>{member.email}</p>
                  </div>
                  <span className="admin-mini-chip">{member.role}</span>
                </li>
              ))
            )}
          </ul>
        </article>
      </section>

      <section className="admin-section admin-dual-grid">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Rendimiento</p>
              <h3>Más pedidos</h3>
            </div>
          </div>
          <ul className="admin-list">
            {topSold.length === 0 ? (
              <li className="admin-empty-inline">Sin datos todavía.</li>
            ) : (
              topSold.map((item) => (
                <li key={item.id} className="admin-list-item">
                  <div>
                    <strong>{item.name}</strong>
                    <p>{item.categoryName}</p>
                  </div>
                  <span className="admin-mini-chip">{item.ordersCount}</span>
                </li>
              ))
            )}
          </ul>
        </article>

        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Rendimiento</p>
              <h3>Menos pedidos</h3>
            </div>
          </div>
          <ul className="admin-list">
            {lowSold.length === 0 ? (
              <li className="admin-empty-inline">Sin datos todavía.</li>
            ) : (
              lowSold.map((item) => (
                <li key={item.id} className="admin-list-item">
                  <div>
                    <strong>{item.name}</strong>
                    <p>{item.categoryName}</p>
                  </div>
                  <span className="admin-mini-chip">{item.ordersCount}</span>
                </li>
              ))
            )}
          </ul>
        </article>
      </section>

      <section className="admin-section">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Likes</p>
              <h3>Platos más valorados</h3>
            </div>
          </div>
          <div className="admin-inline-pills">
            {topLiked.length === 0 ? (
              <span className="admin-empty-inline">Todavía no hay likes.</span>
            ) : (
              topLiked.map((item) => (
                <span key={item.id} className="admin-mini-chip">
                  {item.name} · {item.likes}
                </span>
              ))
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
