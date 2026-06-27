import Link from "next/link";
import { getVenueBrand } from "@menus/shared";
import type { CSSProperties, ReactNode } from "react";
import { AdminRefreshButton } from "./admin-refresh-button";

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
          {visibleNavItems.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={`admin-nav-link${item.key === activeSection ? " is-active" : ""}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="admin-session-card">
          <span className="admin-session-label">Sesión activa</span>
          <strong>{session.name}</strong>
          <p>{session.email}</p>
          <div className="admin-session-meta">
            <span className="admin-role-chip">{formatRole(session.role)}</span>
            <span className="admin-session-venue">{displayRestaurantName}</span>
          </div>
        </div>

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
            <AdminRefreshButton />
            <details className="admin-profile">
              <summary className="admin-profile-trigger">
                <span className="admin-avatar">{session.name.slice(0, 1)}</span>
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
