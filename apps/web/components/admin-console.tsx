"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useRef, type FormEvent, type ChangeEvent } from "react";
import type { AdminRole } from "@menus/shared/admin-auth";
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
  createAdminTeamMember,
  uploadAdminMenuItemMedia,
  deleteAdminMenuItemMedia
} from "../lib/api";

type AdminSessionView = {
  email: string;
  name: string;
  role: AdminRole;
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

type NavSection = "overview" | "menu" | "spaces" | "operations" | "team" | "platform";

const navItems: Array<{ id: NavSection; label: string; icon: string }> = [
  { id: "overview", label: "Resumen", icon: "📊" },
  { id: "menu", label: "Menú", icon: "🍽️" },
  { id: "spaces", label: "Áreas", icon: "🗺️" },
  { id: "operations", label: "Cocina", icon: "👨‍🍳" },
  { id: "team", label: "Equipo", icon: "👥" },
  { id: "platform", label: "SaaS", icon: "⚙️" }
];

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
  const categories = menu ?? [];
  const currentAreas = areas ?? [];
  const currentTables = tables ?? [];
  const currentTeam = team ?? [];
  const primaryCategoryId = categories[0]?.id ?? "";
  const primaryAreaId = currentAreas[0]?.id ?? "";

  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [toast, setToast] = useState("Listo para operar.");
  const [saving, setSaving] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Formulario de categoría
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    emoji: "🍽️",
    order: String(categories.length + 1)
  });

  // Formulario de plato — flujo en 2 pasos: crear → subir foto
  const [itemForm, setItemForm] = useState({
    categoryId: primaryCategoryId,
    name: "",
    description: "",
    price: "8.50",
    etaMinutes: "10"
  });
  const [itemPhotoFile, setItemPhotoFile] = useState<File | null>(null);
  const [itemPhotoPreview, setItemPhotoPreview] = useState<string | null>(null);
  const [itemCreatedId, setItemCreatedId] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Formulario de área
  const [areaForm, setAreaForm] = useState({
    name: "",
    order: String(currentAreas.length + 1)
  });

  // Formulario de mesa
  const [tableForm, setTableForm] = useState({
    label: "",
    areaId: primaryAreaId,
    code: ""
  });

  // Formulario de equipo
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

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setItemPhotoFile(file);
    if (file) {
      const url = URL.createObjectURL(file);
      setItemPhotoPreview(url);
    } else {
      setItemPhotoPreview(null);
    }
  }

  async function handleCreateItemWithPhoto(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!itemForm.categoryId) return;

    setSaving("create-item");
    setToast("Creando plato...");

    try {
      // Paso 1: crear el plato sin foto
      const created = await createAdminMenuItem({
        venueId,
        categoryId: itemForm.categoryId,
        name: itemForm.name,
        description: itemForm.description,
        price: Number(itemForm.price),
        etaMinutes: Number(itemForm.etaMinutes)
      });

      setItemCreatedId(created.id);

      // Paso 2: subir la foto si hay una seleccionada
      if (itemPhotoFile) {
        setUploadingPhoto(true);
        setToast("Subiendo foto...");
        await uploadAdminMenuItemMedia(created.id, itemPhotoFile);
      }

      setToast("Plato creado correctamente ✓");
      setItemForm({
        categoryId: primaryCategoryId,
        name: "",
        description: "",
        price: "8.50",
        etaMinutes: "10"
      });
      setItemPhotoFile(null);
      setItemPhotoPreview(null);
      setItemCreatedId(null);
      if (photoInputRef.current) photoInputRef.current.value = "";
      router.refresh();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "No se pudo crear el plato");
    } finally {
      setSaving(null);
      setUploadingPhoto(false);
    }
  }

  async function handleDeleteMedia(itemId: string, mediaId: string) {
    setSaving(`media-${mediaId}`);
    setToast("Borrando foto...");
    try {
      await deleteAdminMenuItemMedia(itemId, mediaId);
      setToast("Foto eliminada ✓");
      router.refresh();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "No se pudo eliminar la foto");
    } finally {
      setSaving(null);
    }
  }

  function navigateTo(section: NavSection) {
    setActiveSection(section);
    setSidebarOpen(false);
    // Scroll suave al anchor si existe en desktop
    const el = document.getElementById(section);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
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
      {/* ── Overlay para cerrar sidebar en móvil ── */}
      {sidebarOpen && (
        <div
          className="console-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── Sidebar (desktop) / Drawer (móvil) ── */}
      <aside className={`console-sidebar${sidebarOpen ? " console-sidebar--open" : ""}`}>
        <div className="console-brand">
          <div className="console-brand-mark" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', background: 'rgba(255,255,255,0.08)' }}>🍽️</div>
          <div>
            <p className="console-brand-kicker">Menus SaaS</p>
            <strong>{restaurantName}</strong>
          </div>
          <button
            className="console-sidebar-close"
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Cerrar menú"
          >
            ✕
          </button>
        </div>

        <nav className="console-nav" aria-label="Secciones del panel">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`console-nav-link${activeSection === item.id ? " console-nav-link--active" : ""}`}
              onClick={() => navigateTo(item.id)}
            >
              <span className="console-nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="console-sidebar-card">
          <span className="console-sidebar-label">Sesión</span>
          <strong>{session.name}</strong>
          <p>{session.email}</p>
          <span className="console-role-chip">{formatRole(session.role)}</span>
        </div>

        <div className="console-sidebar-actions">
          <Link className="console-button console-button-primary" href={`/menu/${currentTables[0]?.code ?? "qr-sunset-12"}`}>
            Ver demo QR
          </Link>
          <Link className="console-button console-button-secondary" href="/admin/kitchen">
            Ir a cocina
          </Link>
          <a className="console-button console-button-ghost" href="/api/auth/logout">
            Cerrar sesión
          </a>
        </div>
      </aside>

      {/* ── Contenido principal ── */}
      <section className="console-main">
        {/* ── Topbar ── */}
        <header className="console-topbar">
          <button
            className="console-menu-btn"
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menú"
          >
            ☰
          </button>
          <div className="console-topbar-title">
            <p className="console-kicker">
              {navItems.find((n) => n.id === activeSection)?.icon}{" "}
              {session.role === "super_admin" ? "Plataforma" : "Restaurante"}
            </p>
            <h1>Administración</h1>
          </div>

          <div className="console-topbar-actions">
            <button
              className="console-button console-button-secondary"
              type="button"
              onClick={() => router.refresh()}
            >
              ↻
            </button>
            <details className="console-profile">
              <summary className="console-profile-trigger">
                <span className="console-avatar">{session.name.slice(0, 1)}</span>
              </summary>
              <div className="console-profile-menu">
                <a href="/api/auth/logout">Cerrar sesión</a>
                <Link href={`/menu/${currentTables[0]?.code ?? "qr-sunset-12"}`}>Abrir demo</Link>
              </div>
            </details>
          </div>
        </header>

        {/* Toast global */}
        <div className="console-toast-bar" aria-live="polite">
          {toast}
        </div>

        {/* ── Sección: Resumen ── */}
        <section id="overview" className={`console-section${activeSection !== "overview" ? " console-section--hidden" : ""}`}>
          <div className="console-section-head">
            <div>
              <p className="console-section-kicker">Resumen</p>
              <h2>Operación del día</h2>
            </div>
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

        {/* ── Sección: Menú ── */}
        <section id="menu" className={`console-section${activeSection !== "menu" ? " console-section--hidden" : ""}`}>
          <div className="console-section-head">
            <div>
              <p className="console-section-kicker">Menú</p>
              <h2>Categorías y platos</h2>
            </div>
            <span className="console-mini-badge">{categories.length} categorías</span>
          </div>

          <div className="console-grid-two">
            {/* Lista de categorías y platos */}
            <article className="console-panel">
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
                                <p>
                                  {item.active ? "Activo" : "Inactivo"} · {item.likes} likes · {item.ordersCount} pedidos
                                </p>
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

            {/* Formularios de creación */}
            <div className="console-form-stack">
              {/* Nueva categoría */}
              <form
                className="console-panel console-form"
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
                    "Categoría creada ✓"
                  );
                }}
              >
                <div className="console-form-head">
                  <h3>Nueva categoría</h3>
                  <span>Organiza entradas, platos y bebidas.</span>
                </div>
                <label className="console-field">
                  <span>Nombre</span>
                  <input
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm((c) => ({ ...c, name: e.target.value }))}
                    placeholder="Clásicas"
                    required
                  />
                </label>
                <div className="console-inline-fields">
                  <label className="console-field">
                    <span>Emoji</span>
                    <input
                      value={categoryForm.emoji}
                      onChange={(e) => setCategoryForm((c) => ({ ...c, emoji: e.target.value }))}
                      maxLength={2}
                    />
                  </label>
                  <label className="console-field">
                    <span>Orden</span>
                    <input
                      type="number"
                      value={categoryForm.order}
                      onChange={(e) => setCategoryForm((c) => ({ ...c, order: e.target.value }))}
                      min={0}
                    />
                  </label>
                </div>
                <button
                  className="console-button console-button-primary"
                  type="submit"
                  disabled={saving === "create-category"}
                >
                  {saving === "create-category" ? "Guardando..." : "Crear categoría"}
                </button>
              </form>

              {/* Nuevo plato con upload de foto */}
              <form
                className="console-panel console-form"
                onSubmit={handleCreateItemWithPhoto}
              >
                <div className="console-form-head">
                  <h3>Nuevo plato</h3>
                  <span>Se guarda con foto, precio, ETA y descripción.</span>
                </div>

                <label className="console-field">
                  <span>Categoría</span>
                  <select
                    value={itemForm.categoryId}
                    onChange={(e) => setItemForm((c) => ({ ...c, categoryId: e.target.value }))}
                    required
                  >
                    <option value="">Selecciona una categoría</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="console-field">
                  <span>Nombre del plato</span>
                  <input
                    value={itemForm.name}
                    onChange={(e) => setItemForm((c) => ({ ...c, name: e.target.value }))}
                    placeholder="Empanada de Queso Fundido"
                    required
                  />
                </label>

                <label className="console-field">
                  <span>Descripción</span>
                  <textarea
                    rows={3}
                    value={itemForm.description}
                    onChange={(e) => setItemForm((c) => ({ ...c, description: e.target.value }))}
                    placeholder="Crujiente por fuera, suave por dentro..."
                    required
                  />
                </label>

                <div className="console-inline-fields">
                  <label className="console-field">
                    <span>Precio (USD)</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={itemForm.price}
                      onChange={(e) => setItemForm((c) => ({ ...c, price: e.target.value }))}
                      required
                    />
                  </label>
                  <label className="console-field">
                    <span>ETA (min)</span>
                    <input
                      type="number"
                      min="0"
                      value={itemForm.etaMinutes}
                      onChange={(e) => setItemForm((c) => ({ ...c, etaMinutes: e.target.value }))}
                      required
                    />
                  </label>
                </div>

                {/* Upload de foto */}
                <div className="console-field">
                  <span>Foto del plato</span>
                  <label className="console-upload-area" htmlFor="item-photo-input">
                    {itemPhotoPreview ? (
                      <div className="console-upload-preview">
                        <img src={itemPhotoPreview} alt="Preview" />
                        <button
                          type="button"
                          className="console-upload-remove"
                          onClick={(e) => {
                            e.preventDefault();
                            setItemPhotoFile(null);
                            setItemPhotoPreview(null);
                            if (photoInputRef.current) photoInputRef.current.value = "";
                          }}
                          aria-label="Quitar foto"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="console-upload-placeholder">
                        <span className="console-upload-icon">📷</span>
                        <span>Toca para seleccionar una foto</span>
                        <small>JPG, PNG, WEBP · Máx 8 MB</small>
                      </div>
                    )}
                  </label>
                  <input
                    id="item-photo-input"
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    onChange={handlePhotoChange}
                    className="console-upload-input"
                  />
                </div>

                <button
                  className="console-button console-button-primary"
                  type="submit"
                  disabled={saving === "create-item" || uploadingPhoto}
                >
                  {uploadingPhoto
                    ? "Subiendo foto..."
                    : saving === "create-item"
                    ? "Creando plato..."
                    : "Crear plato"}
                </button>

                {itemCreatedId && (
                  <p className="console-notice console-notice--success">
                    Plato creado. ID: {itemCreatedId}
                  </p>
                )}
              </form>
            </div>
          </div>
        </section>

        {/* ── Sección: Áreas y mesas ── */}
        <section id="spaces" className={`console-section${activeSection !== "spaces" ? " console-section--hidden" : ""}`}>
          <div className="console-section-head">
            <div>
              <p className="console-section-kicker">Espacios</p>
              <h2>Áreas y mesas</h2>
            </div>
          </div>

          <div className="console-grid-two">
            {/* Lista de áreas */}
            <article className="console-panel">
              <div className="console-section-head">
                <div>
                  <p className="console-section-kicker">Áreas</p>
                  <h3>Salones, terrazas y zonas</h3>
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

              {/* Lista de mesas */}
              <div className="console-section-head" style={{ marginTop: "1.5rem" }}>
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
                        <p>{table.area ?? "Sin área"}</p>
                        <small>{table.code}</small>
                      </div>
                      <div className="console-table-card-actions">
                        <span className={table.active ? "console-pill-active" : "console-pill-muted"}>
                          {table.sessionActive ? "En uso" : "Libre"}
                        </span>
                        <Link
                          href={`/admin/print-qr?code=${encodeURIComponent(table.code)}&label=${encodeURIComponent(table.label)}&venue=${encodeURIComponent(restaurantName)}`}
                          className="console-button console-button-ghost console-button-sm"
                          target="_blank"
                        >
                          🖨 QR
                        </Link>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </article>

            {/* Formularios */}
            <div className="console-form-stack">
              <form
                className="console-panel console-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void runAction(
                    "create-area",
                    () => createAdminArea({ venueId, name: areaForm.name, order: Number(areaForm.order) }),
                    "Área creada ✓"
                  );
                }}
              >
                <div className="console-form-head">
                  <h3>Nueva área</h3>
                  <span>Terraza, barra, salón principal o food park.</span>
                </div>
                <label className="console-field">
                  <span>Nombre</span>
                  <input
                    value={areaForm.name}
                    onChange={(e) => setAreaForm((c) => ({ ...c, name: e.target.value }))}
                    placeholder="Terraza"
                    required
                  />
                </label>
                <label className="console-field">
                  <span>Orden</span>
                  <input
                    type="number"
                    value={areaForm.order}
                    onChange={(e) => setAreaForm((c) => ({ ...c, order: e.target.value }))}
                    min={0}
                  />
                </label>
                <button
                  className="console-button console-button-primary"
                  type="submit"
                  disabled={saving === "create-area"}
                >
                  {saving === "create-area" ? "Guardando..." : "Crear área"}
                </button>
              </form>

              <form
                className="console-panel console-form"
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
                    "Mesa creada ✓"
                  );
                }}
              >
                <div className="console-form-head">
                  <h3>Nueva mesa</h3>
                  <span>Genera el QR automáticamente al crear la mesa.</span>
                </div>
                <label className="console-field">
                  <span>Nombre / número de mesa</span>
                  <input
                    value={tableForm.label}
                    onChange={(e) => setTableForm((c) => ({ ...c, label: e.target.value }))}
                    placeholder="Mesa 14"
                    required
                  />
                </label>
                <div className="console-inline-fields">
                  <label className="console-field">
                    <span>Área</span>
                    <select
                      value={tableForm.areaId}
                      onChange={(e) => setTableForm((c) => ({ ...c, areaId: e.target.value }))}
                    >
                      <option value="">Sin área</option>
                      {currentAreas.map((area) => (
                        <option key={area.id} value={area.id}>
                          {area.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="console-field">
                    <span>Código QR (opcional)</span>
                    <input
                      value={tableForm.code}
                      onChange={(e) => setTableForm((c) => ({ ...c, code: e.target.value }))}
                      placeholder="Se genera automático"
                    />
                  </label>
                </div>
                <button
                  className="console-button console-button-primary"
                  type="submit"
                  disabled={saving === "create-table"}
                >
                  {saving === "create-table" ? "Guardando..." : "Crear mesa"}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* ── Sección: Operación / Cocina ── */}
        <section id="operations" className={`console-section${activeSection !== "operations" ? " console-section--hidden" : ""}`}>
          <div className="console-section-head">
            <div>
              <p className="console-section-kicker">Operación</p>
              <h2>Actividad en vivo</h2>
            </div>
            <Link className="console-link" href="/admin/kitchen">
              Tablero cocina completo →
            </Link>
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

          <div className="console-stack" style={{ marginTop: "1rem" }}>
            {(kitchen?.orders ?? []).slice(0, 6).map((order) => (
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
                      {item.quantity}× {item.name}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ── Sección: Equipo ── */}
        <section id="team" className={`console-section${activeSection !== "team" ? " console-section--hidden" : ""}`}>
          <div className="console-section-head">
            <div>
              <p className="console-section-kicker">Equipo</p>
              <h2>Usuarios y roles</h2>
            </div>
            <span className="console-mini-badge">{currentTeam.length} miembros</span>
          </div>

          <div className="console-grid-two">
            <article className="console-panel">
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

            <form
              className="console-panel console-form"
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
                  "Usuario creado ✓"
                );
              }}
            >
              <div className="console-form-head">
                <h3>Nuevo usuario</h3>
                <span>Define el acceso del staff por rol y alcance.</span>
              </div>
              <label className="console-field">
                <span>Nombre</span>
                <input
                  value={memberForm.name}
                  onChange={(e) => setMemberForm((c) => ({ ...c, name: e.target.value }))}
                  placeholder="María Pérez"
                  required
                />
              </label>
              <label className="console-field">
                <span>Correo</span>
                <input
                  type="email"
                  value={memberForm.email}
                  onChange={(e) => setMemberForm((c) => ({ ...c, email: e.target.value }))}
                  placeholder="maria@menus.local"
                  required
                />
              </label>
              {session.role === "super_admin" ? (
                <label className="console-field">
                  <span>Alcance</span>
                  <select
                    value={memberForm.venueId}
                    onChange={(e) => setMemberForm((c) => ({ ...c, venueId: e.target.value }))}
                  >
                    <option value="__platform__">Plataforma Menus</option>
                    <option value="venue_sunset_kitchen">Restaurante Demo</option>
                    <option value="venue_sunset_foodpark">Demo Food Park</option>
                  </select>
                </label>
              ) : null}
              <label className="console-field">
                <span>Rol</span>
                <select
                  value={memberForm.role}
                  onChange={(e) =>
                    setMemberForm((c) => ({ ...c, role: e.target.value as AdminTeamMember["role"] }))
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
              <button
                className="console-button console-button-primary"
                type="submit"
                disabled={saving === "create-member"}
              >
                {saving === "create-member" ? "Guardando..." : "Crear usuario"}
              </button>
            </form>
          </div>
        </section>

        {/* ── Sección: SaaS ── */}
        <section id="platform" className={`console-section${activeSection !== "platform" ? " console-section--hidden" : ""}`}>
          <div className="console-section-head">
            <div>
              <p className="console-section-kicker">SaaS</p>
              <h2>Capas de plataforma</h2>
            </div>
            <span className="console-mini-badge">
              {session.role === "super_admin" ? "Acceso total" : "Acceso restaurante"}
            </span>
          </div>

          <div className="console-platform-grid">
            <article className="console-panel">
              <strong>Restaurantes y food parks</strong>
              <p>Gestiona el restaurante y el food park como un scope de operación separado.</p>
            </article>
            <article className="console-panel">
              <strong>Suscripciones</strong>
              <p>Control de planes por tenant. Portal superadmin en próxima fase.</p>
            </article>
            <article className="console-panel">
              <strong>Acceso a paneles</strong>
              <p>Un solo login para saltar entre panel de plataforma, restaurante y cocina sin perder contexto.</p>
            </article>
          </div>
        </section>
      </section>

      {/* ── Bottom Navigation (solo móvil) ── */}
      <nav className="console-bottom-nav" aria-label="Navegación principal">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`console-bottom-nav-item${activeSection === item.id ? " console-bottom-nav-item--active" : ""}`}
            onClick={() => navigateTo(item.id)}
          >
            <span className="console-bottom-nav-icon">{item.icon}</span>
            <span className="console-bottom-nav-label">{item.label}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}
