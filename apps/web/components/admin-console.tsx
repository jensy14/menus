"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getVenueBrand } from "@menus/shared";
import type {
  AdminArea,
  AdminMenuCategory,
  AdminTable,
  AdminTeamMember,
  AdminOverviewResponse,
  KitchenBoardResponse
} from "../lib/api";
import {
  createAdminArea,
  createAdminMenuCategory,
  createAdminMenuItem,
  createAdminTable,
  createAdminTeamMember
} from "../lib/api";

type AdminSessionView = {
  email: string;
  name: string;
  role: "super_admin" | "owner";
  venueId: string | null;
};

type AdminConsoleProps = {
  session: AdminSessionView;
  restaurantName: string;
  venueId: string;
  overview: AdminOverviewResponse | null;
  menu: AdminMenuCategory[] | null;
  areas: AdminArea[] | null;
  tables: AdminTable[] | null;
  kitchen: KitchenBoardResponse | null;
  team: AdminTeamMember[] | null;
};

const roleLabels: Record<AdminTeamMember["role"], string> = {
  super_admin: "Super Admin",
  owner: "Dueño",
  manager: "Gerencia",
  kitchen: "Cocina",
  waiter: "Mesero",
  cashier: "Caja",
  analyst: "Analista"
};

const navItems = [
  { id: "overview", label: "Resumen" },
  { id: "menu", label: "Menú" },
  { id: "spaces", label: "Áreas y mesas" },
  { id: "operations", label: "Operación" },
  { id: "team", label: "Equipo" },
  { id: "platform", label: "SaaS" }
] as const;

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(value);
}

function formatRole(role: string) {
  return roleLabels[role as keyof typeof roleLabels] ?? role;
}

export function AdminConsole({
  session,
  restaurantName,
  venueId,
  overview,
  menu,
  areas,
  tables,
  kitchen,
  team
}: AdminConsoleProps) {
  const router = useRouter();
  const brand = getVenueBrand(venueId);
  const displayRestaurantName = restaurantName.trim().length > 0 ? restaurantName : brand.name;
  const categories = menu ?? [];
  const currentAreas = areas ?? [];
  const currentTables = tables ?? [];
  const currentTeam = team ?? [];
  const primaryCategoryId = categories[0]?.id ?? "";
  const primaryAreaId = currentAreas[0]?.id ?? "";
  const [toast, setToast] = useState("Listo para operar.");
  const [saving, setSaving] = useState<string | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    emoji: "🍽️",
    order: String(categories.length + 1)
  });
  const [itemForm, setItemForm] = useState({
    categoryId: primaryCategoryId,
    name: "",
    description: "",
    price: "8.50",
    etaMinutes: "10",
    mediaType: "image",
    mediaSrc: brand.logo,
    mediaAlt: "Foto del plato"
  });
  const [areaForm, setAreaForm] = useState({
    name: "",
    order: String(currentAreas.length + 1)
  });
  const [tableForm, setTableForm] = useState({
    label: "",
    areaId: primaryAreaId,
    code: ""
  });
  const [memberForm, setMemberForm] = useState({
    venueId: session.role === "super_admin" ? "__platform__" : venueId,
    name: "",
    email: "",
    role: "manager" as AdminTeamMember["role"]
  });

  async function runAction<T>(name: string, action: () => Promise<T>, message: string) {
    setSaving(name);
    setToast("Guardando cambios...");

    try {
      await action();
      setToast(message);
      router.refresh();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "No se pudo completar la acción");
    } finally {
      setSaving(null);
    }
  }

  const stats = [
    { label: "Órdenes abiertas", value: overview?.openOrders ?? 0 },
    { label: "Ventas de hoy", value: overview ? formatMoney(overview.todaySales) : formatMoney(0) },
    { label: "Mesas activas", value: overview?.activeTables ?? 0 },
    { label: "ETA promedio", value: `${overview?.averagePrepMinutes ?? 0} min` },
    { label: "Likes", value: overview?.likesCount ?? 0 },
    { label: "Solicitudes", value: overview?.openWaiterRequests ?? 0 }
  ];

  return (
    <main className="console-shell">
      <aside className="console-sidebar">
        <div className="console-brand">
          <img className="console-brand-mark" src={brand.mark} alt={brand.name} />
          <div>
            <p className="console-brand-kicker">Menus SaaS</p>
            <strong>{displayRestaurantName}</strong>
          </div>
        </div>

        <nav className="console-nav" aria-label="Secciones del panel">
          {navItems.map((item) => (
            <a key={item.id} href={`#${item.id}`} className="console-nav-link">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="console-sidebar-card">
          <span className="console-sidebar-label">Sesión</span>
          <strong>{session.name}</strong>
          <p>{session.email}</p>
          <span className="console-role-chip">{formatRole(session.role)}</span>
        </div>

        <div className="console-sidebar-actions">
          <Link className="console-button console-button-primary" href={`/menu/${brand.demoQrCode}`}>
            Ver demo QR
          </Link>
          <Link className="console-button console-button-secondary" href="/admin/kitchen">
            Ir a cocina
          </Link>
          <Link className="console-button console-button-ghost" href="/api/auth/logout">
            Cerrar sesión
          </Link>
        </div>
      </aside>

      <section className="console-main">
        <header className="console-topbar">
          <div>
            <p className="console-kicker">Console / {session.role === "super_admin" ? "Plataforma" : "Restaurante"}</p>
            <h1>Administración profesional</h1>
            <p className="console-subtitle">
              {brand.name} es el restaurante dentro de Menus. Desde aquí gestionas menú, mesas, equipo y operación.
            </p>
          </div>

          <div className="console-topbar-actions">
            <button className="console-button console-button-secondary" type="button" onClick={() => router.refresh()}>
              Actualizar
            </button>
            <details className="console-profile">
              <summary className="console-profile-trigger">
                <span className="console-avatar">{session.name.slice(0, 1)}</span>
                <span>
                  <strong>{session.name}</strong>
                  <small>{formatRole(session.role)}</small>
                </span>
              </summary>
              <div className="console-profile-menu">
                <Link href="/api/auth/logout">Cerrar sesión</Link>
                <Link href={`/menu/${brand.demoQrCode}`}>Abrir demo</Link>
              </div>
            </details>
          </div>
        </header>

        <section id="overview" className="console-section">
          <div className="console-section-head">
            <div>
              <p className="console-section-kicker">Resumen</p>
              <h2>Operación del día</h2>
            </div>
            <span className="console-toast">{toast}</span>
          </div>

          <div className="console-metrics">
            {stats.map((stat) => (
              <article key={stat.label} className="console-metric">
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
              </article>
            ))}
          </div>
        </section>

        <section id="menu" className="console-section console-grid-two">
          <article className="console-panel">
            <div className="console-section-head">
              <div>
                <p className="console-section-kicker">Menú</p>
                <h2>Categorías y platos</h2>
              </div>
              <span className="console-mini-badge">{categories.length} categorías</span>
            </div>

            <div className="console-stack">
              {categories.length === 0 ? (
                <div className="console-empty">Todavía no hay categorías cargadas.</div>
              ) : (
                categories.map((category) => (
                  <article key={category.id} className="console-list-card">
                    <div className="console-list-card-head">
                      <div>
                        <strong>
                          {category.emoji ?? "•"} {category.name}
                        </strong>
                        <p>{category.active ? "Activa" : "Inactiva"}</p>
                      </div>
                      <span className="console-mini-badge">{category.items.length} platos</span>
                    </div>

                    <ul className="console-item-list">
                      {category.items.length === 0 ? (
                        <li className="console-empty-inline">Sin platos en esta categoría.</li>
                      ) : (
                        category.items.map((item) => (
                          <li key={item.id}>
                            <div>
                              <strong>{item.name}</strong>
                              <p>{item.active ? "Activo" : "Inactivo"} · {item.likes} likes · {item.ordersCount} pedidos</p>
                            </div>
                            <span>{formatMoney(item.price)}</span>
                          </li>
                        ))
                      )}
                    </ul>
                  </article>
                ))
              )}
            </div>
          </article>

          <div className="console-panel console-form-stack">
            <form
              className="console-form"
              onSubmit={(event) => {
                event.preventDefault();
                void runAction(
                  "create-category",
                  () =>
                    createAdminMenuCategory({
                      venueId,
                      name: categoryForm.name,
                      emoji: categoryForm.emoji,
                      order: Number(categoryForm.order)
                    }),
                  "Categoría creada"
                );
              }}
            >
              <div className="console-form-head">
                <h3>Nueva categoría</h3>
                <span>Organiza historias, entradas, platos y bebidas.</span>
              </div>
              <label>
                Nombre
                <input
                  value={categoryForm.name}
                  onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Clásicas"
                  required
                />
              </label>
              <div className="console-inline-fields">
                <label>
                  Emoji
                  <input
                    value={categoryForm.emoji}
                    onChange={(event) => setCategoryForm((current) => ({ ...current, emoji: event.target.value }))}
                    maxLength={2}
                  />
                </label>
                <label>
                  Orden
                  <input
                    type="number"
                    value={categoryForm.order}
                    onChange={(event) => setCategoryForm((current) => ({ ...current, order: event.target.value }))}
                    min={0}
                  />
                </label>
              </div>
              <button className="console-button console-button-primary" type="submit" disabled={saving === "create-category"}>
                {saving === "create-category" ? "Guardando..." : "Crear categoría"}
              </button>
            </form>

            <form
              className="console-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (!itemForm.categoryId) {
                  return;
                }

                void runAction(
                  "create-item",
                  () =>
                    createAdminMenuItem({
                      venueId,
                      categoryId: itemForm.categoryId,
                      name: itemForm.name,
                      description: itemForm.description,
                      price: Number(itemForm.price),
                      etaMinutes: Number(itemForm.etaMinutes),
                      media: itemForm.mediaSrc
                        ? [
                            {
                              type: itemForm.mediaType,
                              src: itemForm.mediaSrc,
                              alt: itemForm.mediaAlt
                            }
                          ]
                        : undefined
                    }),
                  "Plato creado"
                );
              }}
            >
              <div className="console-form-head">
                <h3>Nuevo plato</h3>
                <span>Se guarda con foto, precio, ETA y descripción.</span>
              </div>
              <label>
                Categoría
                <select
                  value={itemForm.categoryId}
                  onChange={(event) => setItemForm((current) => ({ ...current, categoryId: event.target.value }))}
                  required
                >
                  <option value="">Selecciona una categoría</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Nombre
                <input
                  value={itemForm.name}
                  onChange={(event) => setItemForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Empanada de Queso Fundido"
                  required
                />
              </label>
              <label>
                Descripción
                <textarea
                  rows={4}
                  value={itemForm.description}
                  onChange={(event) => setItemForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Crujiente por fuera, suave por dentro..."
                  required
                />
              </label>
              <div className="console-inline-fields">
                <label>
                  Precio
                  <input
                    type="number"
                    step="0.01"
                    value={itemForm.price}
                    onChange={(event) => setItemForm((current) => ({ ...current, price: event.target.value }))}
                    required
                  />
                </label>
                <label>
                  ETA min
                  <input
                    type="number"
                    value={itemForm.etaMinutes}
                    onChange={(event) => setItemForm((current) => ({ ...current, etaMinutes: event.target.value }))}
                    required
                  />
                </label>
              </div>
              <div className="console-inline-fields">
                <label>
                  Tipo media
                  <select
                    value={itemForm.mediaType}
                    onChange={(event) => setItemForm((current) => ({ ...current, mediaType: event.target.value }))}
                  >
                    <option value="image">Imagen</option>
                    <option value="video">Video</option>
                  </select>
                </label>
                <label>
                  URL media
                  <input
                    value={itemForm.mediaSrc}
                    onChange={(event) => setItemForm((current) => ({ ...current, mediaSrc: event.target.value }))}
                    placeholder="/botana/empanadas-queso.webp"
                  />
                </label>
              </div>
              <label>
                Texto alternativo
                <input
                  value={itemForm.mediaAlt}
                  onChange={(event) => setItemForm((current) => ({ ...current, mediaAlt: event.target.value }))}
                  placeholder="Foto del plato"
                />
              </label>
              <button className="console-button console-button-primary" type="submit" disabled={saving === "create-item"}>
                {saving === "create-item" ? "Guardando..." : "Crear plato"}
              </button>
            </form>
          </div>
        </section>

        <section id="spaces" className="console-section console-grid-two">
          <article className="console-panel">
            <div className="console-section-head">
              <div>
                <p className="console-section-kicker">Áreas</p>
                <h2>Salones, terrazas y zonas</h2>
              </div>
              <span className="console-mini-badge">{currentAreas.length} áreas</span>
            </div>
            <div className="console-stack">
              {currentAreas.length === 0 ? (
                <div className="console-empty">Sin áreas configuradas.</div>
              ) : (
                currentAreas.map((area) => (
                  <article key={area.id} className="console-list-card">
                    <div className="console-list-card-head">
                      <div>
                        <strong>{area.name}</strong>
                        <p>Orden {area.order}</p>
                      </div>
                      <span className="console-mini-badge">{area.tablesCount} mesas</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </article>

          <div className="console-panel console-form-stack">
            <form
              className="console-form"
              onSubmit={(event) => {
                event.preventDefault();
                void runAction(
                  "create-area",
                  () =>
                    createAdminArea({
                      venueId,
                      name: areaForm.name,
                      order: Number(areaForm.order)
                    }),
                  "Área creada"
                );
              }}
            >
              <div className="console-form-head">
                <h3>Nueva área</h3>
                <span>Terraza, barra, salón principal o food park.</span>
              </div>
              <label>
                Nombre
                <input
                  value={areaForm.name}
                  onChange={(event) => setAreaForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Terraza"
                  required
                />
              </label>
              <label>
                Orden
                <input
                  type="number"
                  value={areaForm.order}
                  onChange={(event) => setAreaForm((current) => ({ ...current, order: event.target.value }))}
                  min={0}
                />
              </label>
              <button className="console-button console-button-primary" type="submit" disabled={saving === "create-area"}>
                {saving === "create-area" ? "Guardando..." : "Crear área"}
              </button>
            </form>

            <form
              className="console-form"
              onSubmit={(event) => {
                event.preventDefault();
                void runAction(
                  "create-table",
                  () =>
                    createAdminTable({
                      venueId,
                      areaId: tableForm.areaId || null,
                      label: tableForm.label,
                      code: tableForm.code || undefined,
                      active: true
                    }),
                  "Mesa creada"
                );
              }}
            >
              <div className="console-form-head">
                <h3>Nueva mesa</h3>
                <span>Genera el QR y la mesa lista para pedidos.</span>
              </div>
              <label>
                Nombre / mesa
                <input
                  value={tableForm.label}
                  onChange={(event) => setTableForm((current) => ({ ...current, label: event.target.value }))}
                  placeholder="Mesa 14"
                  required
                />
              </label>
              <div className="console-inline-fields">
                <label>
                  Área
                  <select
                    value={tableForm.areaId}
                    onChange={(event) => setTableForm((current) => ({ ...current, areaId: event.target.value }))}
                  >
                    <option value="">Sin área</option>
                    {currentAreas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Código QR
                  <input
                    value={tableForm.code}
                    onChange={(event) => setTableForm((current) => ({ ...current, code: event.target.value }))}
                    placeholder="Opcional"
                  />
                </label>
              </div>
              <button className="console-button console-button-primary" type="submit" disabled={saving === "create-table"}>
                {saving === "create-table" ? "Guardando..." : "Crear mesa"}
              </button>
            </form>

            <div className="console-panel console-mini-panel">
              <div className="console-section-head">
                <div>
                  <p className="console-section-kicker">Mesas</p>
                  <h3>Listado actual</h3>
                </div>
                <span className="console-mini-badge">{currentTables.length}</span>
              </div>
              <div className="console-table-grid">
                {currentTables.length === 0 ? (
                  <div className="console-empty">Todavía no hay mesas.</div>
                ) : (
                  currentTables.map((table) => (
                    <article key={table.id} className="console-table-card">
                      <div>
                        <strong>{table.label}</strong>
                        <p>{table.area ?? "Sin área"} · {table.code}</p>
                      </div>
                      <span className={table.active ? "console-pill-active" : "console-pill-muted"}>
                        {table.sessionActive ? "En uso" : "Libre"}
                      </span>
                    </article>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="operations" className="console-section console-grid-two">
          <article className="console-panel">
            <div className="console-section-head">
              <div>
                <p className="console-section-kicker">Cocina</p>
                <h2>Actividad en vivo</h2>
              </div>
              <span className="console-mini-badge">{kitchen?.summary.totalActive ?? 0} activos</span>
            </div>
            <div className="console-metrics console-metrics-compact">
              <article className="console-metric">
                <span>En cocina</span>
                <strong>{kitchen?.summary.inKitchen ?? 0}</strong>
              </article>
              <article className="console-metric">
                <span>Servidos hoy</span>
                <strong>{kitchen?.summary.servedToday ?? 0}</strong>
              </article>
              <article className="console-metric">
                <span>ETA cola</span>
                <strong>{kitchen?.summary.averageQueueMinutes ?? 0} min</strong>
              </article>
              <article className="console-metric">
                <span>Solicitudes abiertas</span>
                <strong>{kitchen?.summary.openWaiterRequests ?? 0}</strong>
              </article>
            </div>
          </article>

          <article className="console-panel">
            <div className="console-section-head">
              <div>
                <p className="console-section-kicker">Pedidos</p>
                <h2>Lo último de la operación</h2>
              </div>
              <Link className="console-link" href="/admin/kitchen">
                Abrir cocina completa
              </Link>
            </div>
            <div className="console-stack">
              {(kitchen?.orders ?? []).slice(0, 4).map((order) => (
                <article key={order.id} className="console-list-card">
                  <div className="console-list-card-head">
                    <div>
                      <strong>{order.table}</strong>
                      <p>{order.area ?? "Sin área"} · ETA {order.etaMinutes} min</p>
                    </div>
                    <span className="console-mini-badge">{order.status}</span>
                  </div>
                  <div className="console-micro-list">
                    {order.items.map((item) => (
                      <span key={`${order.id}-${item.name}`}>
                        {item.quantity}x {item.name}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </article>
        </section>

        <section id="team" className="console-section console-grid-two">
          <article className="console-panel">
            <div className="console-section-head">
              <div>
                <p className="console-section-kicker">Equipo</p>
                <h2>Usuarios y roles</h2>
              </div>
              <span className="console-mini-badge">{currentTeam.length} miembros</span>
            </div>
            <div className="console-stack">
              {currentTeam.length === 0 ? (
                <div className="console-empty">Aún no hay usuarios creados para este scope.</div>
              ) : (
                currentTeam.map((member) => (
                  <article key={member.id} className="console-list-card">
                    <div className="console-list-card-head">
                      <div>
                        <strong>{member.name}</strong>
                        <p>{member.email}</p>
                      </div>
                      <span className="console-mini-badge">{formatRole(member.role)}</span>
                    </div>
                    <div className="console-micro-list">
                      <span>{member.venueId ?? "Plataforma Menus"}</span>
                      <span>{member.active ? "Activo" : "Inactivo"}</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </article>

          <div className="console-panel console-form-stack">
            <form
              className="console-form"
              onSubmit={(event) => {
                event.preventDefault();
                const scopeVenueId =
                  session.role === "super_admin"
                    ? memberForm.venueId === "__platform__"
                      ? null
                      : memberForm.venueId || venueId
                    : venueId;

                void runAction(
                  "create-member",
                  () =>
                    createAdminTeamMember({
                      venueId: scopeVenueId,
                      name: memberForm.name,
                      email: memberForm.email,
                      role: memberForm.role,
                      active: true
                    }),
                  "Usuario creado"
                );
              }}
            >
              <div className="console-form-head">
                <h3>Nuevo usuario</h3>
                <span>Define el acceso del staff por rol y alcance.</span>
              </div>
              <label>
                Nombre
                <input
                  value={memberForm.name}
                  onChange={(event) => setMemberForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="María Pérez"
                  required
                />
              </label>
              <label>
                Correo
                <input
                  type="email"
                  value={memberForm.email}
                  onChange={(event) => setMemberForm((current) => ({ ...current, email: event.target.value }))}
                  placeholder="maria@botana.com.do"
                  required
                />
              </label>
              {session.role === "super_admin" ? (
                <label>
                  Alcance
                  <select
                    value={memberForm.venueId}
                    onChange={(event) => setMemberForm((current) => ({ ...current, venueId: event.target.value }))}
                  >
                    <option value="__platform__">Plataforma Menus</option>
                    <option value="venue_sunset_kitchen">Restaurante demo</option>
                    <option value="venue_mar_y_fuego">Mar y Fuego</option>
                    <option value="venue_sunset_foodpark">Food Park demo</option>
                  </select>
                </label>
              ) : null}
              <label>
                Rol
                <select
                  value={memberForm.role}
                  onChange={(event) =>
                    setMemberForm((current) => ({ ...current, role: event.target.value as AdminTeamMember["role"] }))
                  }
                >
                  <option value="manager">Gerencia</option>
                  <option value="kitchen">Cocina</option>
                  <option value="waiter">Mesero</option>
                  <option value="cashier">Caja</option>
                  <option value="analyst">Analista</option>
                  <option value="owner">Dueño</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </label>
              <button className="console-button console-button-primary" type="submit" disabled={saving === "create-member"}>
                {saving === "create-member" ? "Guardando..." : "Crear usuario"}
              </button>
            </form>
          </div>
        </section>

        <section id="platform" className="console-section">
          <div className="console-section-head">
            <div>
              <p className="console-section-kicker">SaaS</p>
              <h2>Capas de plataforma</h2>
            </div>
            <span className="console-mini-badge">{session.role === "super_admin" ? "Acceso total" : "Acceso restaurante"}</span>
          </div>

          <div className="console-platform-grid">
            <article className="console-panel">
              <strong>Restaurantes y food parks</strong>
              <p>Gestiona restaurantes, food parks y scopes de operación de forma separada dentro de la plataforma.</p>
            </article>
            <article className="console-panel">
              <strong>Suscripciones y cobros</strong>
              <p>Próximo paso para facturación, planes por tenant y control de acceso administrativo.</p>
            </article>
            <article className="console-panel">
              <strong>Acceso a paneles</strong>
              <p>Un solo login para saltar entre panel de plataforma, restaurante y cocina sin perder contexto.</p>
            </article>
          </div>
        </section>
      </section>
    </main>
  );
}
