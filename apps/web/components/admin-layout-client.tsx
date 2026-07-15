"use client";

import Link from "next/link";
import { useState, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { getVenueBrand } from "@menus/shared";
import type { AdminRole } from "@menus/shared";
import { AdminSidebar } from "./admin-sidebar";
import { getKitchenBoard, updateOrderStatus, updateWaiterRequestStatus } from "../lib/api";

export type UnifiedNotification = {
  id: string;
  table: string;
  type: "call_waiter" | "request_bill" | "order";
  createdAt: string;
  description: string;
};

const BellIcon = () => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ width: "22px", height: "22px", color: "#475569" }}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
  </svg>
);

const WaiterCallIcon = () => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ width: "20px", height: "20px", color: "#2563eb" }}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const RequestBillIcon = () => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ width: "20px", height: "20px", color: "#10b981" }}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 8h6m-6 4h6m-6 4h6M5 19V5a2 2 0 012-2h10a2 2 0 012 2v14l-2-2-2 2-2-2-2 2-2-2-2 2z" />
  </svg>
);

const DishOrderIcon = () => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ width: "20px", height: "20px", color: "#ea580c" }}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
);

// Dominican Republic Time Formatter (America/Santo_Domingo timezone) formatted as "hh:mm am/pm"
function formatTimeDR(isoString: string) {
  try {
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Santo_Domingo",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    }).format(new Date(isoString));
    return formatted.toLowerCase();
  } catch (e) {
    return "";
  }
}

// Shared persistent global state for admin notifications (prevents resets on page transitions)
let globalWaiterRequests: UnifiedNotification[] = [];
let globalListeners: Set<(reqs: UnifiedNotification[]) => void> = new Set();
let globalInterval: NodeJS.Timeout | null = null;
let globalActiveVenueId: string | null = null;
let globalIsFetching = false;
let globalRequestsCount = 0;

function playChime() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // d5
    osc.frequency.setValueAtTime(880.00, ctx.currentTime + 0.1); // a5
    
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch (e) {
    console.warn("AudioContext blocked or not supported:", e);
  }
}

async function fetchRequests(venueId: string) {
  if (globalIsFetching || !venueId) return;
  globalIsFetching = true;
  try {
    const data = await getKitchenBoard(venueId);
    
    // Map waiter requests (unresolved calls/bills)
    const mappedRequests: UnifiedNotification[] = data.waiterRequests.map(r => ({
      id: r.id,
      table: r.table,
      type: r.type,
      createdAt: r.createdAt,
      description: r.type === "call_waiter" ? "Llamó al mesero" : "Pidió la cuenta"
    }));

    // Map submitted orders (unattended dish orders)
    const mappedOrders: UnifiedNotification[] = data.orders
      .filter(o => o.status === "submitted")
      .map(o => ({
        id: o.id,
        table: o.table,
        type: "order",
        createdAt: o.createdAt,
        description: `Pidió: ${o.items.map(item => `${item.quantity}x ${item.name}`).join(", ")}`
      }));

    // Combine them and sort chronologically (oldest first)
    const combined = [...mappedRequests, ...mappedOrders]
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    // Play synthesizer chime if open requests/orders increased
    const incomingOpenCount = combined.length;
    if (incomingOpenCount > globalRequestsCount) {
      playChime();
    }
    
    globalWaiterRequests = combined;
    globalRequestsCount = combined.length;
    
    // Notify all active listeners
    globalListeners.forEach((listener) => listener(globalWaiterRequests));
  } catch (error) {
    console.error("Error polling notifications globally:", error);
  } finally {
    globalIsFetching = false;
  }
}

function startGlobalPolling(venueId: string) {
  if (globalActiveVenueId !== venueId) {
    globalActiveVenueId = venueId;
    void fetchRequests(venueId);
  }
  
  if (!globalInterval) {
    globalInterval = setInterval(() => {
      if (globalActiveVenueId) {
        void fetchRequests(globalActiveVenueId);
      }
    }, 5000);
  }
}

function registerListener(listener: (reqs: UnifiedNotification[]) => void, venueId: string) {
  globalListeners.add(listener);
  listener(globalWaiterRequests);
  
  startGlobalPolling(venueId);
  
  return () => {
    globalListeners.delete(listener);
    if (globalListeners.size === 0 && globalInterval) {
      clearInterval(globalInterval);
      globalInterval = null;
      globalActiveVenueId = null;
    }
  };
}

async function resolveRequestGlobally(requestId: string) {
  const item = globalWaiterRequests.find((r) => r.id === requestId);
  if (!item) return;

  // Optimistically remove request from list
  globalWaiterRequests = globalWaiterRequests.filter((r) => r.id !== requestId);
  globalRequestsCount = globalWaiterRequests.length;
  globalListeners.forEach((listener) => listener(globalWaiterRequests));

  try {
    if (item.type === "order") {
      await updateOrderStatus(requestId, "in_kitchen");
    } else {
      await updateWaiterRequestStatus(requestId, "closed");
    }
  } catch (err) {
    console.error("Error resolving notification item:", err);
  }
}

async function resolveAllRequestsGlobally() {
  const itemsToResolve = [...globalWaiterRequests];
  if (itemsToResolve.length === 0) return;
  
  // Optimistically clear list
  globalWaiterRequests = [];
  globalRequestsCount = 0;
  globalListeners.forEach((listener) => listener(globalWaiterRequests));
  
  try {
    await Promise.all(
      itemsToResolve.map((item) => {
        if (item.type === "order") {
          return updateOrderStatus(item.id, "in_kitchen");
        } else {
          return updateWaiterRequestStatus(item.id, "closed");
        }
      })
    );
  } catch (err) {
    console.error("Error resolving all notifications:", err);
  }
}

type AdminSessionView = {
  email: string;
  name: string;
  role: AdminRole;
  venueId: string | null;
};

type AdminLayoutClientProps = {
  session: AdminSessionView;
  restaurantName: string;
  brandVenueId?: string | null;
  children: ReactNode;
};

export function AdminLayoutClient({
  session,
  restaurantName,
  brandVenueId,
  children
}: AdminLayoutClientProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [waiterRequests, setWaiterRequests] = useState<UnifiedNotification[]>(globalWaiterRequests);

  const containerRef = useRef<HTMLDivElement>(null);

  // Click outside to close notifications dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setBellOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const pathname = usePathname();
  let activeSection: "overview" | "menu" | "spaces" | "operations" | "team" | "platform" = "overview";
  if (pathname.startsWith("/admin/menu")) activeSection = "menu";
  else if (pathname.startsWith("/admin/spaces")) activeSection = "spaces";
  else if (pathname.startsWith("/admin/operations")) activeSection = "operations";
  else if (pathname.startsWith("/admin/team")) activeSection = "team";
  else if (pathname.startsWith("/admin/platform")) activeSection = "platform";

  const activeVenueId = brandVenueId ?? session.venueId ?? "venue_sunset_kitchen";
  const brand = getVenueBrand(activeVenueId);
  const displayRestaurantName = restaurantName.trim().length > 0 ? restaurantName : brand.name;
  const shellStyle = { ["--restaurant-accent" as string]: "#1f3b85" } as CSSProperties;

  const pendingCount = waiterRequests.length;

  // Background polling subscription
  useEffect(() => {
    const unsubscribe = registerListener(setWaiterRequests, activeVenueId);
    return unsubscribe;
  }, [activeVenueId]);

  return (
    <main className={`console-shell ${collapsed ? "sidebar-collapsed" : ""}`} style={shellStyle}>
      <AdminSidebar
        session={session}
        restaurantName={displayRestaurantName}
        activeSection={activeSection}
        venueId={brandVenueId}
        mobileOpen={sidebarOpen}
        onMobileClose={() => setSidebarOpen(false)}
        onCollapseChange={setCollapsed}
      />

      <section className="console-main">
        {/* Mobile menu trigger */}
        <div className="mobile-only" style={{ padding: "12px 24px 0", background: "transparent" }}>
          <button
            className="console-menu-btn"
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menú"
            style={{ margin: 0 }}
          >
            ☰
          </button>
        </div>

        {children}
      </section>

      {/* Permanent Floating Bell Icon */}
      <div className="permanent-bell-container" ref={containerRef}>
        <button
          type="button"
          className="permanent-bell-btn"
          onClick={() => setBellOpen(!bellOpen)}
          title="Notificaciones"
        >
          <span className="bell-emoji"><BellIcon /></span>
          {pendingCount > 0 && (
            <span className="bell-badge">{pendingCount}</span>
          )}
        </button>

        {bellOpen && (
          <div className="permanent-bell-dropdown">
            <div className="bell-dropdown-header">
              <h3>Solicitudes</h3>
              {pendingCount > 0 && (
                <button
                  type="button"
                  className="bell-mark-all-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    void resolveAllRequestsGlobally();
                  }}
                >
                  Marcar leídas
                </button>
              )}
            </div>
            <div className="bell-dropdown-content">
              {waiterRequests.length === 0 ? (
                <div className="bell-empty">No hay solicitudes pendientes</div>
              ) : (
                waiterRequests.map((req) => (
                  <div key={req.id} className="bell-item bell-item-open">
                    <div className="bell-item-info">
                      <span className="bell-item-icon">
                        {req.type === "call_waiter" ? (
                          <WaiterCallIcon />
                        ) : req.type === "request_bill" ? (
                          <RequestBillIcon />
                        ) : (
                          <DishOrderIcon />
                        )}
                      </span>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <strong>{req.table}</strong>
                          <span className="bell-item-time">{formatTimeDR(req.createdAt)}</span>
                        </div>
                        <p>{req.description}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="bell-item-action"
                      onClick={(e) => {
                        e.stopPropagation();
                        void resolveRequestGlobally(req.id);
                      }}
                    >
                      Atender
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .permanent-bell-container {
          position: fixed;
          top: 20px;
          right: 24px;
          z-index: 990; /* Detrás del backdrop de modales (z-index: 1000) */
        }

        .permanent-bell-btn {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: #ffffff;
          border: 1px solid rgba(15, 23, 42, 0.08);
          box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.1);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          transition: all 0.2s ease-in-out;
          outline: none;
        }

        .permanent-bell-btn:hover {
          transform: scale(1.05);
          box-shadow: 0 20px 25px -5px rgba(15, 23, 42, 0.15), 0 10px 10px -5px rgba(15, 23, 42, 0.15);
          border-color: rgba(15, 23, 42, 0.15);
        }

        .permanent-bell-btn:active {
          transform: scale(0.95);
        }

        .bell-emoji {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .bell-badge {
          position: absolute;
          top: -2px;
          right: -2px;
          background: #ef4444;
          color: white;
          font-size: 0.72rem;
          font-weight: 800;
          min-width: 18px;
          height: 18px;
          padding: 0 4px;
          border-radius: 9px;
          display: grid;
          place-items: center;
          border: 2px solid #ffffff;
        }

        .permanent-bell-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          width: 320px;
          background: #ffffff;
          border: 1px solid rgba(15, 23, 42, 0.08);
          border-radius: 16px;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-height: 400px;
          overflow-y: auto;
          animation: slideDown 0.2s ease-out;
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .bell-dropdown-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 8px;
          border-bottom: 1px solid rgba(15, 23, 42, 0.06);
          margin-bottom: 8px;
        }

        .bell-dropdown-header h3 {
          margin: 0;
          font-size: 0.9rem;
          font-weight: 700;
          color: #0f172a;
        }

        .bell-mark-all-btn {
          background: transparent;
          border: none;
          color: #2563eb;
          font-size: 0.72rem;
          font-weight: 700;
          cursor: pointer;
          padding: 4px 8px;
          border-radius: 6px;
          transition: background 0.15s;
        }

        .bell-mark-all-btn:hover {
          background: #eff6ff;
        }

        .bell-dropdown-content {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .bell-empty {
          padding: 24px 12px;
          text-align: center;
          color: #64748b;
          font-size: 0.85rem;
        }

        .bell-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px;
          border-radius: 10px;
          transition: all 0.15s;
        }

        .bell-item-open {
          background: #f8fafc;
          border: 1px solid rgba(15, 23, 42, 0.03);
          border-left: 4px solid #2563eb;
        }

        .bell-item-open:hover {
          background: #f1f5f9;
        }

        .bell-item-closed {
          background: #f0fdf4;
          border: 1px solid rgba(16, 185, 129, 0.08);
          border-left: 4px solid #10b981;
          opacity: 0.85;
        }

        .bell-item-info {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .bell-item-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: #ffffff;
          box-shadow: 0 1px 3px rgba(0,0,0,0.05);
        }

        .bell-item-info strong {
          display: block;
          font-size: 0.82rem;
          color: #0f172a;
        }

        .bell-item-time {
          font-size: 0.65rem;
          color: #64748b;
          font-weight: 500;
        }

        .bell-item-info p {
          margin: 0;
          font-size: 0.72rem;
          color: #64748b;
        }

        .bell-item-status-closed {
          font-size: 0.72rem;
          font-weight: 700;
          color: #15803d;
          padding: 4px 8px;
          background: #dcfce7;
          border-radius: 6px;
        }

        .bell-item-action {
          background: #2563eb;
          color: #ffffff;
          border: none;
          padding: 6px 12px;
          font-size: 0.75rem;
          font-weight: 600;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.15s;
        }

        .bell-item-action:hover {
          background: #1d4ed8;
        }

        @media (max-width: 900px) {
          .permanent-bell-container {
            top: 14px;
            right: 16px;
          }
        }
      `}</style>
    </main>
  );
}
