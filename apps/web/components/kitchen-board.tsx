"use client";

import { useEffect, useState } from "react";
import { getBotanaItemVisual } from "@menus/shared";
import {
  getKitchenBoard,
  updateOrderStatus,
  updateWaiterRequestStatus,
  type KitchenBoardResponse,
  type KitchenOrder,
  type KitchenWaiterRequest
} from "../lib/api";

type KitchenBoardProps = {
  venueId: string;
  initialBoard: KitchenBoardResponse | null;
};

const orderBuckets = [
  {
    title: "Nuevos",
    subtitle: "Recibidos por el sistema",
    statuses: ["submitted"] as const
  },
  {
    title: "En cocina",
    subtitle: "Ya asignados a preparación",
    statuses: ["accepted", "in_kitchen"] as const
  },
  {
    title: "Servidos",
    subtitle: "A la espera de cierre",
    statuses: ["served"] as const
  },
  {
    title: "Historial",
    subtitle: "Cerrados o cancelados",
    statuses: ["closed", "cancelled"] as const
  }
];

function matchesBucket(
  statuses: readonly KitchenOrder["status"][],
  status: KitchenOrder["status"]
) {
  return statuses.includes(status);
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("es-DO", {
    timeZone: "America/Santo_Domingo",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function nextOrderStatus(status: KitchenOrder["status"]): KitchenOrder["status"] | null {
  if (status === "submitted") {
    return "accepted";
  }
  if (status === "accepted") {
    return "in_kitchen";
  }
  if (status === "in_kitchen") {
    return "served";
  }
  if (status === "served") {
    return "closed";
  }

  return null;
}

function nextRequestStatus(status: KitchenWaiterRequest["status"]) {
  if (status === "open") {
    return "in_progress" as const;
  }
  if (status === "in_progress") {
    return "closed" as const;
  }

  return null;
}

export function KitchenBoard({ venueId, initialBoard }: KitchenBoardProps) {
  const [board, setBoard] = useState<KitchenBoardResponse | null>(initialBoard);
  const [notice, setNotice] = useState("Cargando cocina...");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function refreshBoard(silent = false) {
    if (!silent) {
      setRefreshing(true);
    }

    try {
      const nextBoard = await getKitchenBoard(venueId);
      setBoard(nextBoard);
      setNotice("Cocina sincronizada.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "No se pudo actualizar la cocina");
    } finally {
      if (!silent) {
        setRefreshing(false);
      }
    }
  }

  useEffect(() => {
    const interval = window.setInterval(() => {
      void refreshBoard(true);
    }, 10000);

    return () => {
      window.clearInterval(interval);
    };
  }, [venueId]);

  async function advanceOrder(order: KitchenOrder) {
    const nextStatus = nextOrderStatus(order.status);
    if (!nextStatus) {
      return;
    }

    setBusyId(order.id);
    try {
      await updateOrderStatus(order.id, nextStatus);
      await refreshBoard(true);
      setNotice(`Pedido ${order.table} actualizado a ${nextStatus}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "No se pudo actualizar el pedido");
    } finally {
      setBusyId(null);
    }
  }

  async function advanceRequest(request: KitchenWaiterRequest) {
    const nextStatus = nextRequestStatus(request.status);
    if (!nextStatus) {
      return;
    }

    setBusyId(request.id);
    try {
      await updateWaiterRequestStatus(request.id, nextStatus);
      await refreshBoard(true);
      setNotice(`Solicitud ${request.table} actualizada.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "No se pudo actualizar la solicitud");
    } finally {
      setBusyId(null);
    }
  }

  if (!board) {
    return (
      <section className="kitchen-shell">
        <div className="notice notice-info">{notice}</div>
      </section>
    );
  }

  const displayBoard = {
    ...board,
    orders: board.orders.map((order) => ({
      ...order,
      items: order.items.map((item) => ({
        ...item,
        name: getBotanaItemVisual(item.name).name
      }))
    }))
  };

  return (
    <section className="kitchen-shell">
      <div className="kitchen-head">
        <div>
          <p className="eyebrow">Cocina en vivo</p>
          <h1>Pedidos y solicitudes en tiempo real</h1>
          <p className="lede">
            La cola de cocina, las órdenes por mesa y las llamadas al mesero sincronizadas desde
            el backend.
          </p>
        </div>
        <div className="board-actions">
          <button className="pill pill-soft" onClick={() => void refreshBoard()} disabled={refreshing}>
            {refreshing ? "Actualizando..." : "Actualizar"}
          </button>
          <span className="board-hint">{notice}</span>
        </div>
      </div>

      <section className="stats kitchen-stats">
        <article className="stat-card">
          <span>Órdenes activas</span>
          <strong>{board.summary.totalActive}</strong>
        </article>
        <article className="stat-card">
          <span>En cocina</span>
          <strong>{board.summary.inKitchen}</strong>
        </article>
        <article className="stat-card">
          <span>Servidos hoy</span>
          <strong>{board.summary.servedToday}</strong>
        </article>
        <article className="stat-card">
          <span>Solicitudes abiertas</span>
          <strong>{board.summary.openWaiterRequests}</strong>
        </article>
        <article className="stat-card">
          <span>ETA cola</span>
          <strong>{board.summary.averageQueueMinutes}m</strong>
        </article>
      </section>

      <section className="kitchen-grid">
        {orderBuckets.map((bucket) => {
          const orders = displayBoard.orders.filter((order) =>
            matchesBucket(bucket.statuses, order.status)
          );

          return (
            <article key={bucket.title} className="kitchen-column">
              <div className="kitchen-column-head">
                <div>
                  <h2>{bucket.title}</h2>
                  <p>{bucket.subtitle}</p>
                </div>
                <span className="tag">{orders.length}</span>
              </div>
              <div className="kitchen-cards">
                {orders.length === 0 ? (
                  <div className="empty-state">Sin pedidos en esta cola.</div>
                ) : (
                  orders.map((order) => (
                    <article key={order.id} className="kitchen-card">
                      <div className="kitchen-card-top">
                        <div>
                          <strong>{order.table}</strong>
                          <span>{order.area ?? "Sin área"} · {formatTime(order.createdAt)}</span>
                        </div>
                        <span className={`status-pill status-${order.status}`}>{order.status}</span>
                      </div>
                      <div className="kitchen-card-meta">
                        <span>Total ${order.total.toFixed(2)}</span>
                        <span>ETA {order.etaMinutes}m</span>
                      </div>
                      <ul className="kitchen-item-list">
                        {order.items.map((item) => (
                          <li key={`${order.id}-${item.name}`}>
                            <span>
                              {item.quantity}x {item.name}
                              {item.notes ? <small>{item.notes}</small> : null}
                            </span>
                            <strong>${(item.unitPrice * item.quantity).toFixed(2)}</strong>
                          </li>
                        ))}
                      </ul>
                      <div className="card-actions">
                        {nextOrderStatus(order.status) ? (
                          <button
                            className="primary small"
                            onClick={() => void advanceOrder(order)}
                            disabled={busyId === order.id}
                          >
                            {busyId === order.id ? "Actualizando..." : "Avanzar estado"}
                          </button>
                        ) : null}
                      </div>
                    </article>
                  ))
                )}
              </div>
            </article>
          );
        })}
      </section>

      <section className="request-board">
        <article className="panel request-panel">
          <div className="kitchen-column-head">
            <div>
              <h2>Solicitudes del mesero</h2>
              <p>Atiende llamadas y cuentas sin perder contexto de la mesa.</p>
            </div>
            <span className="tag">{board.waiterRequests.length}</span>
          </div>
          <div className="request-list">
            {board.waiterRequests.length === 0 ? (
              <div className="empty-state">No hay solicitudes abiertas.</div>
            ) : (
              board.waiterRequests.map((request) => (
                <article key={request.id} className="request-card">
                  <div>
                    <strong>{request.table}</strong>
                    <p>{request.type === "call_waiter" ? "Llamar mesero" : "Solicitar cuenta"}</p>
                    <span>{formatTime(request.createdAt)} · {request.status}</span>
                  </div>
                  <button
                    className="secondary small"
                    onClick={() => void advanceRequest(request)}
                    disabled={busyId === request.id}
                  >
                    {busyId === request.id ? "Procesando..." : "Resolver"}
                  </button>
                </article>
              ))
            )}
          </div>
        </article>
      </section>
    </section>
  );
}
