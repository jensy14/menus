"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getVenueBrand, type AdminRole } from "@menus/shared";

type AdminSidebarProps = {
  session: {
    name: string;
    email: string;
    role: AdminRole;
    venueId: string | null;
  };
  restaurantName: string;
  activeSection: string;
  venueId?: string | null;
  onNavigate?: (section: any) => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  onCollapseChange?: (collapsed: boolean) => void;
};

type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
};

const roleLabels: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  owner: "Dueño",
  manager: "Gerencia",
  kitchen: "Cocina",
  waiter: "Mesero",
  cashier: "Caja",
  analyst: "Analista"
};

// Crisp SVG Icons in place of Emojis
const OverviewIcon = () => (
  <svg className="sidebar-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);

const MenuIcon = () => (
  <svg className="sidebar-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
);

const SpacesIcon = () => (
  <svg className="sidebar-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const OperationsIcon = () => (
  <svg className="sidebar-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343a7.99 7.99 0 012.344 5.657z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 16.121A3 3 0 1012.015 11L11 14H9" />
  </svg>
);

const TeamIcon = () => (
  <svg className="sidebar-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);

const PlatformIcon = () => (
  <svg className="sidebar-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const allNavItems: NavItem[] = [
  { id: "overview", label: "Resumen", href: "/admin", icon: <OverviewIcon /> },
  { id: "menu", label: "Menú", href: "/admin/menu", icon: <MenuIcon /> },
  { id: "spaces", label: "Áreas y mesas", href: "/admin/spaces", icon: <SpacesIcon /> },
  { id: "operations", label: "Cocina", href: "/admin/operations", icon: <OperationsIcon /> },
  { id: "team", label: "Equipo", href: "/admin/team", icon: <TeamIcon /> },
  { id: "platform", label: "SaaS", href: "/admin/platform", icon: <PlatformIcon /> }
];

export function AdminSidebar({
  session,
  restaurantName,
  activeSection,
  venueId,
  onNavigate,
  mobileOpen = false,
  onMobileClose,
  onCollapseChange
}: AdminSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const brand = getVenueBrand(venueId ?? session.venueId);
  const displayRestaurantName = restaurantName.trim().length > 0 ? restaurantName : brand.name;

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 900);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("menus:sidebar-collapsed");
    const isCollapsedVal = saved === "true";
    setCollapsed(isCollapsedVal);
    if (onCollapseChange) {
      onCollapseChange(isCollapsedVal);
    }
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  const isCollapsed = collapsed && !isMobile;

  const handleToggleCollapse = () => {
    const nextValue = !collapsed;
    setCollapsed(nextValue);
    localStorage.setItem("menus:sidebar-collapsed", String(nextValue));
    if (onCollapseChange) {
      onCollapseChange(nextValue);
    }
  };

  const visibleNavItems = allNavItems.filter(
    (item) => item.id !== "platform" || session.role === "super_admin"
  );

  return (
    <>
      {/* Overlay for mobile drawer */}
      {mobileOpen && (
        <div
          className="console-overlay"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`console-sidebar admin-sidebar ${isCollapsed ? "sidebar-collapsed" : ""} ${
          mobileOpen ? "console-sidebar--open" : ""
        } ${!isMounted ? "no-transition" : ""}`}
      >
        {/* Top Brand Header */}
        <div className="console-brand">
          {!isCollapsed && (
            <div className="console-brand-copy">
              <p className="console-brand-kicker">Menus SaaS</p>
              <strong>{displayRestaurantName}</strong>
            </div>
          )}
          
          {/* Collapse toggle (Desktop only) */}
          <button
            type="button"
            className="sidebar-collapse-toggle no-mobile"
            onClick={handleToggleCollapse}
            aria-label={isCollapsed ? "Expandir menú" : "Colapsar menú"}
          >
            {isCollapsed ? (
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                style={{ width: "20px", height: "20px" }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            ) : (
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
                style={{ width: "16px", height: "16px" }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            )}
          </button>

          {/* Close button (Mobile only) */}
          <button
            className="console-sidebar-close mobile-only"
            type="button"
            onClick={onMobileClose}
            aria-label="Cerrar menú"
          >
            ✕
          </button>
        </div>

        {/* Navigation links */}
        <nav className="console-nav" aria-label="Navegación del panel">
          {visibleNavItems.map((item) => {
            const isActive = activeSection === item.id;
            const content = (
              <>
                <span className="console-nav-icon">{item.icon}</span>
                {!isCollapsed && <span className="console-nav-label-text">{item.label}</span>}
              </>
            );

            if (onNavigate) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`console-nav-link ${isActive ? "console-nav-link--active" : ""}`}
                  title={isCollapsed ? item.label : undefined}
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                className={`console-nav-link ${isActive ? "console-nav-link--active" : ""}`}
                title={isCollapsed ? item.label : undefined}
              >
                {content}
              </Link>
            );
          })}
        </nav>

      </aside>

      <style jsx global>{`
        .truncate {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .sidebar-icon {
          width: 20px;
          height: 20px;
          display: block;
        }
        .sidebar-collapse-toggle {
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 8px;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: white;
          transition: all 0.2s;
          margin-left: auto; /* Aligns to right when sidebar is open */
        }
        .sidebar-collapse-toggle:hover {
          background: rgba(255, 255, 255, 0.16);
        }
        .sidebar-collapsed .sidebar-collapse-toggle {
          margin: 0 auto !important; /* Centers button when sidebar is collapsed */
        }
        .console-avatar-sm {
          width: 32px;
          height: 32px;
          display: grid;
          place-items: center;
          border-radius: 8px;
          background: linear-gradient(135deg, #3b82f6, #2563eb);
          color: white;
          font-weight: 700;
          font-size: 0.9rem;
        }
        .console-sidebar-card-collapsed {
          display: flex;
          justify-content: center;
          padding: 8px 0;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        }
        .btn-icon-only {
          padding: 0 !important;
          min-width: 40px !important;
          width: 40px !important;
          height: 40px !important;
          border-radius: 50% !important;
        }
        .no-transition, .no-transition * {
          transition: none !important;
        }
        @media (max-width: 900px) {
          .no-mobile {
            display: none !important;
          }
        }
        @media (min-width: 901px) {
          .mobile-only {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
}
