import Link from "next/link";
import { botanaBrand } from "@menus/shared";
import type { ReactNode } from "react";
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
  activeSection,
  title,
  subtitle,
  eyebrow,
  children,
  primaryAction
}: AdminShellProps) {
  const visibleNavItems = navItems.filter((item) => item.key !== "platform" || session.role === "super_admin");

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <img className="admin-brand-mark" src={botanaBrand.assets.mark} alt="Botana" />
          <div>
            <p className="admin-brand-kicker">Menus SaaS</p>
            <strong>{restaurantName}</strong>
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
          <span className="admin-session-label">Sesión</span>
          <strong>{session.name}</strong>
          <p>{session.email}</p>
          <span className="admin-role-chip">{formatRole(session.role)}</span>
        </div>

        <div className="admin-sidebar-actions">
          <Link className="admin-button admin-button-primary" href={`/menu/${botanaBrand.qrCode}`}>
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
                <Link href={`/menu/${botanaBrand.qrCode}`}>Abrir demo</Link>
              </div>
            </details>
          </div>
        </header>

        {children}
      </section>
    </main>
  );
}
