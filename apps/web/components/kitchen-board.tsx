"use client";

import { useEffect, useState } from "react";
import {
  getKitchenBoard,
  updateOrderStatus,
  type KitchenBoardResponse,
  type KitchenOrder
} from "../lib/api";

type KitchenBoardProps = {
  venueId: string;
  initialBoard: KitchenBoardResponse | null;
};

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("es-DO", {
    timeZone: "America/Santo_Domingo",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function KitchenBoard({ venueId, initialBoard }: KitchenBoardProps) {
  const [board, setBoard] = useState<KitchenBoardResponse | null>(initialBoard);
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function refreshBoard(silent = false) {
    try {
      const nextBoard = await getKitchenBoard(venueId);
      setBoard(nextBoard);
    } catch (error) {
      if (!silent) {
        setNotice(error instanceof Error ? error.message : "No se pudo actualizar la cocina");
      } else {
        console.warn("Actualización silenciosa de cocina suspendida temporalmente:", error);
      }
    }
  }

  useEffect(() => {
    const interval = window.setInterval(() => {
      void refreshBoard(true);
    }, 4000);

    return () => {
      window.clearInterval(interval);
    };
  }, [venueId]);

  async function handleAdvanceOrder(order: KitchenOrder) {
    let nextStatus: KitchenOrder["status"] | null = null;
    if (order.status === "submitted") {
      nextStatus = "in_kitchen";
    } else if (order.status === "accepted" || order.status === "in_kitchen") {
      nextStatus = "served";
    }

    if (!nextStatus) return;

    setBusyId(order.id);
    try {
      await updateOrderStatus(order.id, nextStatus);
      await refreshBoard(true);
      setNotice(`Pedido de la mesa ${order.table} actualizado.`);
      setTimeout(() => setNotice(""), 3000);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "No se pudo actualizar el pedido");
    } finally {
      setBusyId(null);
    }
  }

  if (!board) {
    return (
      <section className="kitchen-shell">
        <div className="notice-banner">Cargando tablero de cocina...</div>
      </section>
    );
  }

  // Filtrar pedidos pendientes de ser servidos (activos en cocina)
  const activeOrders = board.orders.filter(
    (order) => order.status === "submitted" || order.status === "accepted" || order.status === "in_kitchen"
  );

  // Ordenar cronológicamente (más antiguo primero)
  const sortedOrders = [...activeOrders].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  return (
    <section className="kitchen-shell">
      {notice && <div className="notice-banner" style={{ marginBottom: "20px" }}>{notice}</div>}

      <div className="kitchen-list-rows">
        {sortedOrders.length === 0 ? (
          <div className="kitchen-empty-state">
            <div className="empty-icon">🎉</div>
            <h3>¡Todo al día en cocina!</h3>
            <p>Las nuevas comandas ingresadas por los clientes aparecerán aquí automáticamente en tiempo real.</p>
          </div>
        ) : (
          sortedOrders.map((order) => (
            <div
              key={order.id}
              className={`kitchen-row-item ${order.status === "submitted" ? "is-new" : "is-preparing"}`}
            >
              {/* Columna 1: Mesa, Área y Hora */}
              <div className="row-col-meta">
                <span className="row-table-tag">{order.table}</span>
                <span className="row-area-text">{order.area ?? "Comedor"}</span>
                <span className="row-time">🕒 {formatTime(order.createdAt)}</span>
              </div>

              {/* Columna 2: Detalle de Platos (Layout horizontal modular) */}
              <div className="row-col-items">
                <div className="items-list-horizontal">
                  {order.items.map((item) => (
                    <div key={`${order.id}-${item.name}`} className="horizontal-item">
                      <span className="item-qty-badge">{item.quantity}x</span>
                      <div className="item-text-wrapper">
                        <strong className="item-title">{item.name}</strong>
                        {item.notes && (
                          <span className="item-notes-tooltip" title={item.notes}>
                            📝 {item.notes}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Columna 3: Acciones rápidas a la derecha */}
              <div className="row-col-action">
                <button
                  className={`row-action-btn ${order.status === "submitted" ? "btn-start" : "btn-complete"}`}
                  onClick={() => void handleAdvanceOrder(order)}
                  disabled={busyId === order.id}
                  type="button"
                >
                  {busyId === order.id ? (
                    "..."
                  ) : order.status === "submitted" ? (
                    "👨‍🍳 Preparar"
                  ) : (
                    "✓ Entregado"
                  )}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <style jsx>{`
        .kitchen-shell {
          padding: 16px 0;
          display: flex;
          flex-direction: column;
          width: 100%;
        }

        .kitchen-list-rows {
          display: flex;
          flex-direction: column;
          gap: 16px;
          width: 100%;
        }

        .kitchen-row-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: white;
          border: 1px solid rgba(148, 163, 184, 0.16);
          border-radius: 20px;
          padding: 18px 24px;
          gap: 24px;
          box-shadow: 
            0 4px 12px rgba(15, 23, 42, 0.01),
            0 10px 25px rgba(15, 23, 42, 0.02);
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          width: 100%;
          box-sizing: border-box;
        }

        .kitchen-row-item:hover {
          transform: translateX(4px);
          border-color: rgba(148, 163, 184, 0.28);
          box-shadow: 
            0 8px 20px rgba(15, 23, 42, 0.04),
            0 20px 40px rgba(15, 23, 42, 0.03);
        }

        .kitchen-row-item.is-new {
          border-left: 6px solid #2563eb;
        }

        .kitchen-row-item.is-preparing {
          border-left: 6px solid #eab308;
        }

        .row-col-meta {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 150px;
          flex-shrink: 0;
          border-right: 1px solid rgba(148, 163, 184, 0.12);
          padding-right: 20px;
        }

        .row-table-tag {
          font-weight: 900;
          font-size: 1.15rem;
          color: #0f172a;
          letter-spacing: -0.01em;
        }

        .row-area-text {
          font-size: 0.74rem;
          color: #2563eb;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }

        .row-time {
          font-size: 0.78rem;
          color: #64748b;
          font-weight: 600;
        }

        .row-col-items {
          flex: 1;
          min-width: 0;
        }

        .items-list-horizontal {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }

        .horizontal-item {
          display: flex;
          align-items: center;
          background: #f8fafc;
          border: 1px solid rgba(148, 163, 184, 0.1);
          border-radius: 12px;
          padding: 8px 14px;
          gap: 10px;
          max-width: 320px;
          box-shadow: 0 2px 4px rgba(15, 23, 42, 0.01);
        }

        .item-qty-badge {
          font-weight: 800;
          color: #2563eb;
          font-size: 0.82rem;
          background: rgba(37, 99, 235, 0.08);
          padding: 2px 6px;
          border-radius: 6px;
        }

        .item-text-wrapper {
          display: flex;
          flex-direction: column;
        }

        .item-title {
          font-size: 0.92rem;
          color: #1e293b;
          font-weight: 700;
        }

        .item-notes-tooltip {
          font-size: 0.74rem;
          color: #b45309;
          background: #fffbeb;
          padding: 2px 8px;
          border-radius: 6px;
          border: 1px solid #fde68a;
          margin-top: 4px;
          width: fit-content;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 200px;
        }

        .row-col-action {
          min-width: 130px;
          flex-shrink: 0;
          display: flex;
          justify-content: flex-end;
        }

        .row-action-btn {
          padding: 12px 20px;
          border-radius: 12px;
          font-weight: 800;
          font-size: 0.88rem;
          cursor: pointer;
          border: 0;
          transition: all 0.2s ease;
          width: 100%;
          text-align: center;
          box-shadow: 0 4px 10px rgba(15, 23, 42, 0.04);
        }

        .btn-start {
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          color: white;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.18);
        }

        .btn-start:hover {
          background: linear-gradient(135deg, #1d4ed8, #1e40af);
          transform: translateY(-1px);
          box-shadow: 0 6px 16px rgba(37, 99, 235, 0.28);
        }

        .btn-complete {
          background: linear-gradient(135deg, #10b981, #059669);
          color: white;
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.18);
        }

        .btn-complete:hover {
          background: linear-gradient(135deg, #059669, #047857);
          transform: translateY(-1px);
          box-shadow: 0 6px 16px rgba(16, 185, 129, 0.28);
        }

        .row-action-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none !important;
          box-shadow: none !important;
        }

        .kitchen-empty-state {
          text-align: center;
          padding: 80px 24px;
          color: #64748b;
          background: white;
          border: 2px dashed rgba(148, 163, 184, 0.28);
          border-radius: 28px;
          max-width: 500px;
          margin: 40px auto;
          box-sizing: border-box;
        }

        .empty-icon {
          font-size: 3.2rem;
          margin-bottom: 16px;
        }

        .kitchen-empty-state h3 {
          margin: 0 0 10px;
          color: #0f172a;
          font-size: 1.25rem;
          font-weight: 800;
        }

        .kitchen-empty-state p {
          margin: 0;
          font-size: 0.92rem;
          line-height: 1.6;
        }

        .notice-banner {
          padding: 12px 16px;
          border-radius: 14px;
          font-size: 0.88rem;
          background: rgba(16, 185, 129, 0.08);
          color: #065f46;
          border: 1px solid rgba(16, 185, 129, 0.16);
          font-weight: 600;
        }
      `}</style>
    </section>
  );
}
