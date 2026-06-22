"use client";

import { useEffect, useState, useTransition } from "react";
import type { AdminArea, AdminTable } from "../lib/api";
import { createAdminArea, createAdminTable } from "../lib/api";

type AdminSpacesPanelProps = {
  venueId: string;
  areas: AdminArea[];
  tables: AdminTable[];
};

export function AdminSpacesPanel({ venueId, areas, tables }: AdminSpacesPanelProps) {
  const currentAreas = areas ?? [];
  const currentTables = tables ?? [];
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState("Gestiona áreas, mesas y códigos QR.");
  const [saving, setSaving] = useState<string | null>(null);
  const [areaForm, setAreaForm] = useState({
    name: "",
    order: String(currentAreas.length + 1)
  });
  const [tableForm, setTableForm] = useState({
    label: "",
    areaId: currentAreas[0]?.id ?? "",
    code: ""
  });

  useEffect(() => {
    if (!tableForm.areaId && currentAreas[0]?.id) {
      setTableForm((current) => ({ ...current, areaId: currentAreas[0].id }));
    }
  }, [currentAreas, tableForm.areaId]);

  async function runAction(action: string, task: () => Promise<unknown>, successMessage: string) {
    setSaving(action);
    setToast("Guardando cambios...");

    try {
      await task();
      setToast(successMessage);
      startTransition(() => {
        window.location.reload();
      });
    } catch (error) {
      setToast(error instanceof Error ? error.message : "No se pudo completar la acción");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="admin-content">
      <section className="admin-section">
        <div className="admin-section-head">
          <div>
            <p className="admin-section-kicker">Espacios</p>
            <h2>Áreas y mesas</h2>
          </div>
          <span className="admin-status-chip">{toast}</span>
        </div>

        <div className="admin-summary-grid admin-summary-grid-tight">
          <article className="admin-summary-card">
            <span>Áreas</span>
            <strong>{currentAreas.length}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Mesas</span>
            <strong>{currentTables.length}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Mesas activas</span>
            <strong>{currentTables.filter((table) => table.active).length}</strong>
          </article>
          <article className="admin-summary-card">
            <span>QR listos</span>
            <strong>{currentTables.filter((table) => table.code).length}</strong>
          </article>
        </div>
      </section>

      <section className="admin-dual-grid">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Áreas</p>
              <h3>Salones, terrazas y food park</h3>
            </div>
            <span className="admin-mini-chip">{currentAreas.length}</span>
          </div>

          <ul className="admin-list">
            {currentAreas.length === 0 ? (
              <li className="admin-empty-inline">Sin áreas configuradas.</li>
            ) : (
              currentAreas.map((area) => (
                <li key={area.id} className="admin-list-item">
                  <div>
                    <strong>{area.name}</strong>
                    <p>{area.tablesCount} mesas · orden {area.order}</p>
                  </div>
                </li>
              ))
            )}
          </ul>

          <form
            className="admin-form admin-form-inline"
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
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">Nueva área</p>
                <h3>Crear espacio</h3>
              </div>
            </div>

            <label className="admin-field">
              <span>Nombre</span>
              <input
                className="admin-input"
                value={areaForm.name}
                onChange={(event) => setAreaForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Terraza"
                required
              />
            </label>

            <label className="admin-field">
              <span>Orden</span>
              <input
                className="admin-input"
                type="number"
                value={areaForm.order}
                onChange={(event) => setAreaForm((current) => ({ ...current, order: event.target.value }))}
                min={0}
              />
            </label>

            <button className="admin-button admin-button-primary" type="submit" disabled={saving === "create-area"}>
              {saving === "create-area" ? "Guardando..." : "Crear área"}
            </button>
          </form>
        </article>

        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Mesas</p>
              <h3>Generación de QR</h3>
            </div>
            <span className="admin-mini-chip">{currentTables.length}</span>
          </div>

          <ul className="admin-list">
            {currentTables.length === 0 ? (
              <li className="admin-empty-inline">Todavía no hay mesas.</li>
            ) : (
              currentTables.map((table) => (
                <li key={table.id} className="admin-list-item">
                  <div>
                    <strong>{table.label}</strong>
                    <p>{table.area ?? "Sin área"} · {table.code}</p>
                  </div>
                  <span className={`admin-mini-chip ${table.active ? "is-success" : "is-muted"}`}>
                    {table.active ? "Activa" : "Inactiva"}
                  </span>
                </li>
              ))
            )}
          </ul>

          <form
            className="admin-form admin-form-inline"
            onSubmit={(event) => {
              event.preventDefault();
              void runAction(
                "create-table",
                () =>
                  createAdminTable({
                    venueId,
                    areaId: tableForm.areaId || null,
                    label: tableForm.label,
                    code: tableForm.code || undefined
                  }),
                "Mesa creada"
              );
            }}
          >
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">Nueva mesa</p>
                <h3>Asignar QR</h3>
              </div>
            </div>

            <label className="admin-field">
              <span>Nombre / mesa</span>
              <input
                className="admin-input"
                value={tableForm.label}
                onChange={(event) => setTableForm((current) => ({ ...current, label: event.target.value }))}
                placeholder="Mesa 14"
                required
              />
            </label>

            <label className="admin-field">
              <span>Área</span>
              <select
                className="admin-select"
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

            <label className="admin-field">
              <span>Código QR</span>
              <input
                className="admin-input"
                value={tableForm.code}
                onChange={(event) => setTableForm((current) => ({ ...current, code: event.target.value }))}
                placeholder="Opcional"
              />
            </label>

            <button className="admin-button admin-button-primary" type="submit" disabled={saving === "create-table"}>
              {saving === "create-table" ? "Guardando..." : "Crear mesa"}
            </button>
          </form>
        </article>
      </section>
    </div>
  );
}
