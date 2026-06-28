import Link from "next/link";
import { getVenueBrand } from "@menus/shared";
import type { CSSProperties, ReactNode } from "react";

const navItems = [
  { key: "overview", label: "Resumen", href: "/admin" },
  { key: "menu", label: "Menú", href: "/admin/menu" },
  { key: "spaces", label: "Áreas y mesas", href: "/admin/spaces" },
  { key: "operations", label: "Operación", href: "/admin/operations" },
  { key: "team", label: "Equipo", href: "/admin/team" },
  { key: "platform", label: "SaaS", href: "/admin/platform" }
] as const;

type AdminSessionView = {
  email: string;
  name: string;
  role: "super_admin" | "owner";
  venueId: string | null;
};

type AdminShellProps = {
  session: AdminSessionView;
  restaurantName: string;
  brandVenueId?: string | null;
  activeSection: (typeof navItems)[number]["key"];
  title: string;
  subtitle: string;
  eyebrow: string;
  children: ReactNode;
  primaryAction?: ReactNode;
};

function formatRole(role: AdminSessionView["role"]) {
  return role === "super_admin" ? "Super Admin" : "Dueño";
}

export function AdminShell({
  session,
  restaurantName,
  brandVenueId,
  activeSection,
  title,
  subtitle,
  eyebrow,
  children,
  primaryAction
}: AdminShellProps) {
  const brand = getVenueBrand(brandVenueId ?? session.venueId);
  const displayRestaurantName = restaurantName.trim().length > 0 ? restaurantName : brand.name;
  const shellStyle = { ["--restaurant-accent" as string]: "#1f3b85" } as CSSProperties;
  const visibleNavItems = navItems.filter((item) => item.key !== "platform" || session.role === "super_admin");
  const configItems = visibleNavItems.filter((item) => item.key === "spaces" || item.key === "team");
  const mainItems = visibleNavItems.filter(
    (item) => item.key !== "spaces" && item.key !== "team" && item.key !== "platform" && item.key !== "operations"
  );
  const platformItems = visibleNavItems.filter((item) => item.key === "platform");

  return (
    <main className="admin-layout" style={shellStyle}>
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-badge">
            <img className="admin-brand-logo" src="/menu-brand.png" alt="Menus SaaS" />
          </div>
          <div className="admin-brand-copy">
            <p className="admin-brand-kicker">Panel administrativo</p>
            <strong>Menus SaaS</strong>
            <span>{displayRestaurantName}</span>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Navegación del panel">
          <div className="admin-nav-group">
            <p className="admin-nav-group-title">Principal</p>
            <div className="admin-nav-list">
              {mainItems.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`admin-nav-link${item.key === activeSection ? " is-active" : ""}`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="admin-nav-group">
            <p className="admin-nav-group-title">Configuración</p>
            <div className="admin-nav-list">
              {configItems.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`admin-nav-link${item.key === activeSection ? " is-active" : ""}`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {platformItems.length > 0 ? (
            <div className="admin-nav-group">
              <p className="admin-nav-group-title">Plataforma</p>
              <div className="admin-nav-list">
                {platformItems.map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`admin-nav-link${item.key === activeSection ? " is-active" : ""}`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </nav>

        <div className="admin-sidebar-actions">
          <Link className="admin-button admin-button-primary" href={`/menu/${brand.demoQrCode}`}>
            Ver demo QR
          </Link>
          <Link className="admin-button admin-button-secondary" href="/admin/operations">
            Ir a cocina
          </Link>
          <Link className="admin-button admin-button-ghost" href="/api/auth/logout">
            Cerrar sesión
          </Link>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-header">
          <div>
            <p className="admin-eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            <p className="admin-subtitle">{subtitle}</p>
          </div>

          <div className="admin-header-actions">
            {primaryAction}
            <details className="admin-profile">
              <summary className="admin-profile-trigger">
                <span className="admin-profile-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
                    <path d="M12 12a4.75 4.75 0 1 0-4.75-4.75A4.76 4.76 0 0 0 12 12Zm0 2.25c-4.02 0-7.5 2.07-7.5 4.75V20h15v-.99c0-2.68-3.48-4.76-7.5-4.76Z" />
                  </svg>
                </span>
                <span>
                  <strong>{session.name}</strong>
                  <small>{formatRole(session.role)}</small>
                </span>
              </summary>
              <div className="admin-profile-menu">
                <Link href="/api/auth/logout">Cerrar sesión</Link>
                <Link href={`/menu/${brand.demoQrCode}`}>Abrir demo</Link>
              </div>
            </details>
          </div>
        </header>

        {children}
      </section>
    </main>
  );
}
