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
  const activeOrders = kitchen?.summary.totalActive ?? overview?.openOrders ?? 0;
  const queueMinutes = kitchen?.summary.averageQueueMinutes ?? overview?.averagePrepMinutes ?? 0;
  const healthState =
    (overview?.openWaiterRequests ?? 0) > 0
      ? {
          label: "Requiere atención",
          detail: `${overview?.openWaiterRequests ?? 0} solicitudes pendientes`,
          tone: "warning"
        }
      : {
          label: "Sin incidencias",
          detail: "No hay solicitudes bloqueando operación",
          tone: "success"
        };

  const summaryCards = [
    {
      label: "Ventas de hoy",
      value: overview ? formatMoney(overview.todaySales) : formatMoney(0),
      detail: `${activeOrders} órdenes activas`
    },
    {
      label: "Mesas activas",
      value: overview?.activeTables ?? 0,
      detail: `${currentTables.length} mesas registradas`
    },
    {
      label: "ETA promedio",
      value: `${overview?.averagePrepMinutes ?? 0} min`,
      detail: `Cola estimada de ${queueMinutes} min`
    },
    {
      label: "Likes",
      value: overview?.likesCount ?? 0,
      detail: `${menuItems.length} platos en catálogo`
    },
    {
      label: "Solicitudes",
      value: overview?.openWaiterRequests ?? 0,
      detail: healthState.detail
    },
    {
      label: "Equipo",
      value: currentTeam.length,
      detail: "Usuarios con acceso al panel"
    }
  ];

  const quickLinks = [
    {
      href: "/admin/menu",
      title: "Menú",
      body: `${categories.length} categorías y ${menuItems.length} platos listos para editar.`,
      meta: "Gestionar catálogo"
    },
    {
      href: "/admin/spaces",
      title: "Áreas y mesas",
      body: `${currentAreas.length} áreas y ${currentTables.length} mesas configuradas.`,
      meta: "Revisar distribución"
    },
    {
      href: "/admin/operations",
      title: "Operación",
      body: `${activeOrders} órdenes activas y ${kitchen?.waiterRequests.length ?? 0} solicitudes vivas.`,
      meta: "Abrir cocina"
    },
    {
      href: "/admin/team",
      title: "Equipo",
      body: `${currentTeam.length} usuarios con acceso y roles disponibles.`,
      meta: "Administrar accesos"
    }
  ];

  const overviewCells = [
    {
      label: "Estado",
      value: activeOrders > 0 ? "Operando" : "En espera",
      detail: `${overview?.openOrders ?? 0} órdenes abiertas`
    },
    {
      label: "Catálogo",
      value: `${categories.length} categorías`,
      detail: `${menuItems.length} platos activos`
    },
    {
      label: "Cocina",
      value: `${activeOrders}`,
      detail: "órdenes activas"
    },
    {
      label: "Equipo",
      value: `${currentTeam.length}`,
      detail: "usuarios del panel"
    },
    {
      label: "Salud",
      value: healthState.label,
      detail: healthState.detail,
      tone: healthState.tone
    }
  ];

  return (
    <div className="admin-content">
      <section className="admin-section">
        <article className="admin-overview-panel">
          <div className="admin-overview-hero">
            <div>
              <p className="admin-section-kicker">Resumen</p>
              <h2>Centro de control</h2>
              <p className="admin-overview-copy">
                Un dashboard más claro para seguir la operación del día, priorizar acciones y entrar rápido a cada módulo.
              </p>
            </div>

            <div className="admin-overview-actions">
              <Link className="admin-button admin-button-primary" href="/admin/operations">
                Abrir operación
              </Link>
              <Link className="admin-button admin-button-secondary" href="/admin/menu">
                Editar menú
              </Link>
            </div>
          </div>

          <div className="admin-overview-grid">
            {overviewCells.map((cell) => (
              <article
                key={cell.label}
                className={`admin-overview-cell${cell.tone ? ` is-${cell.tone}` : ""}`}
              >
                <span>{cell.label}</span>
                <strong>{cell.value}</strong>
                <p>{cell.detail}</p>
              </article>
            ))}
          </div>
        </article>
      </section>

      <section className="admin-section">
        <div className="admin-summary-grid">
          {summaryCards.map((card) => (
            <article key={card.label} className="admin-summary-card">
              <span>{card.label}</span>
              <strong>{card.value}</strong>
              <p>{card.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="admin-section">
        <div className="admin-section-head">
          <div>
            <p className="admin-section-kicker">Accesos</p>
            <h2>Módulos principales</h2>
          </div>
          <span className={`admin-status-chip${healthState.tone === "warning" ? " is-warning" : ""}`}>
            {healthState.label}
          </span>
        </div>

        <div className="admin-link-grid">
          {quickLinks.map((item) => (
            <Link key={item.href} href={item.href} className="admin-link-card">
              <strong>{item.title}</strong>
              <p>{item.body}</p>
              <span className="admin-link-meta">{item.meta}</span>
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
