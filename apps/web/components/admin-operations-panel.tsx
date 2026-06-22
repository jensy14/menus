import { KitchenBoard } from "./kitchen-board";
import type { KitchenBoardResponse } from "../lib/api";

type AdminOperationsPanelProps = {
  venueId: string;
  kitchen: KitchenBoardResponse | null;
};

export function AdminOperationsPanel({ venueId, kitchen }: AdminOperationsPanelProps) {
  return (
    <div className="admin-content">
      <section className="admin-section">
        <div className="admin-section-head">
          <div>
            <p className="admin-section-kicker">Operación</p>
            <h2>Cocina en vivo</h2>
          </div>
          <span className="admin-status-chip">Actualización automática</span>
        </div>

        <div className="admin-summary-grid admin-summary-grid-tight">
          <article className="admin-summary-card">
            <span>Órdenes activas</span>
            <strong>{kitchen?.summary.totalActive ?? 0}</strong>
          </article>
          <article className="admin-summary-card">
            <span>En cocina</span>
            <strong>{kitchen?.summary.inKitchen ?? 0}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Servidos hoy</span>
            <strong>{kitchen?.summary.servedToday ?? 0}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Solicitudes abiertas</span>
            <strong>{kitchen?.summary.openWaiterRequests ?? 0}</strong>
          </article>
          <article className="admin-summary-card">
            <span>ETA cola</span>
            <strong>{kitchen?.summary.averageQueueMinutes ?? 0}m</strong>
          </article>
        </div>
      </section>

      <KitchenBoard venueId={venueId} initialBoard={kitchen} />
    </div>
  );
}
