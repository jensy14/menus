"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import type { AdminArea, AdminTable } from "../lib/api";
import {
  createAdminArea,
  createAdminTable,
  deleteAdminTable,
  updateAdminArea,
  updateAdminTable,
  closeAdminTableSession
} from "../lib/api";

type AdminSpacesPanelProps = {
  venueId: string;
  areas: AdminArea[];
  tables: AdminTable[];
};

const pageSizes = [10, 25, 50, 100];

type TableDraft = {
  label: string;
  areaId: string | null;
  code: string;
  active: boolean;
};

type AreaDraft = {
  name: string;
  order: string;
};

function formatDateTime(value: string | null | undefined) {
  const date = new Date(value ?? "");
  if (Number.isNaN(date.getTime())) {
    return "Sin fecha";
  }

  return date.toLocaleString("es-DO", {
    timeZone: "America/Santo_Domingo",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function createTableDraft(table?: AdminTable): TableDraft {
  if (table) {
    return {
      label: table.label,
      areaId: table.areaId,
      code: table.code,
      active: table.active
    };
  }

  return {
    label: "",
    areaId: null,
    code: "",
    active: true
  };
}

function createAreaDraft(area?: AdminArea): AreaDraft {
  if (area) {
    return {
      name: area.name,
      order: String(area.order)
    };
  }

  return {
    name: "",
    order: "1"
  };
}

export function AdminSpacesPanel({ venueId, areas, tables }: AdminSpacesPanelProps) {
  const router = useRouter();
  const currentAreas = areas ?? [];
  const [panelTables, setPanelTables] = useState<AdminTable[]>(tables ?? []);
  const currentTables = panelTables;
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setPanelTables(tables ?? []);
  }, [tables]);
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState<"all" | string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [tableDialogOpen, setTableDialogOpen] = useState(false);
  const [tableDeleteDialogOpen, setTableDeleteDialogOpen] = useState(false);
  const [tableMode, setTableMode] = useState<"create" | "edit">("edit");
  const [selectedTable, setSelectedTable] = useState<AdminTable | null>(null);
  const [tableDraft, setTableDraft] = useState<TableDraft>(createTableDraft());
  const [tableQrDataUrl, setTableQrDataUrl] = useState("");
  const [areaDialogOpen, setAreaDialogOpen] = useState(false);
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(currentAreas[0]?.id ?? null);
  const [areaMode, setAreaMode] = useState<"create" | "edit">("edit");
  const [areaDraft, setAreaDraft] = useState<AreaDraft>(createAreaDraft(currentAreas[0]));

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (areaMode === "create") {
      setAreaDraft(createAreaDraft());
      return;
    }

    const selected = currentAreas.find((area) => area.id === selectedAreaId) ?? currentAreas[0];
    if (selected) {
      setSelectedAreaId(selected.id);
      setAreaDraft(createAreaDraft(selected));
    }
  }, [areaMode, currentAreas, selectedAreaId]);

  const filteredTables = useMemo(() => {
    const term = search.trim().toLowerCase();
    return currentTables.filter((table) => {
      const matchesSearch =
        term.length === 0 ||
        table.label.toLowerCase().includes(term) ||
        table.code.toLowerCase().includes(term);
      const matchesArea =
        areaFilter === "all" || (areaFilter === "none" ? table.areaId === null : table.areaId === areaFilter);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? table.active : !table.active);
      return matchesSearch && matchesArea && matchesStatus;
    });
  }, [areaFilter, currentTables, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTables.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTables = filteredTables.slice((safePage - 1) * pageSize, safePage * pageSize);
  const selectedArea = areaMode === "create" ? null : currentAreas.find((area) => area.id === selectedAreaId) ?? currentAreas[0] ?? null;

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  useEffect(() => {
    const code = tableDraft.code.trim();
    if (!code) {
      setTableQrDataUrl("");
      return;
    }

    let cancelled = false;

    void QRCode.toDataURL(`${window.location.origin}/menu/${code}`, {
      margin: 1,
      width: 280,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0f2d6f",
        light: "#ffffff"
      }
    }).then((dataUrl) => {
      if (!cancelled) {
        setTableQrDataUrl(dataUrl);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [tableDraft.code]);

  async function runAction(
    action: string,
    task: () => Promise<unknown>,
    successMessage: string,
    afterSuccess?: () => void
  ) {
    setSaving(action);
    setToast("Guardando cambios...");

    try {
      await task();
      setToast(successMessage);
      afterSuccess?.();
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setToast(error instanceof Error ? error.message : "No se pudo completar la acción");
    } finally {
      setSaving(null);
    }
  }

  function openCreateTableDialog() {
    setTableMode("create");
    setSelectedTable(null);
    setTableDraft(createTableDraft());
    setTableDeleteDialogOpen(false);
    setTableDialogOpen(true);
  }

  function openEditTableDialog(table: AdminTable) {
    setTableMode("edit");
    setSelectedTable(table);
    setTableDraft(createTableDraft(table));
    setTableDeleteDialogOpen(false);
    setTableDialogOpen(true);
  }

  async function saveTable() {
    if (tableMode === "create") {
      await runAction(
        "create-table",
        () =>
          createAdminTable({
            venueId,
            areaId: tableDraft.areaId,
            label: tableDraft.label,
            code: tableDraft.code || undefined,
            active: tableDraft.active
          }),
        "Mesa creada",
        () => {
          setTableDialogOpen(false);
        }
      );
      return;
    }

    if (!selectedTable) {
      return;
    }

    await runAction(
      `update-table-${selectedTable.id}`,
      () =>
        updateAdminTable(selectedTable.id, {
          areaId: tableDraft.areaId,
          label: tableDraft.label,
          code: tableDraft.code,
          active: tableDraft.active
        }),
      "Mesa actualizada",
      () => {
        setTableDialogOpen(false);
      }
    );
  }

  async function removeSelectedTable() {
    if (!selectedTable) {
      return;
    }

    await runAction(
      `delete-table-${selectedTable.id}`,
      () => deleteAdminTable(selectedTable.id),
      "Mesa eliminada",
      () => {
        setTableDeleteDialogOpen(false);
        setTableDialogOpen(false);
        setSelectedTable(null);
      }
    );
  }

  async function closeSelectedTableSession() {
    if (!selectedTable) {
      return;
    }

    await runAction(
      `close-table-session-${selectedTable.id}`,
      async () => {
        await closeAdminTableSession(selectedTable.id);
        setPanelTables((prev) =>
          prev.map((t) => (t.id === selectedTable.id ? { ...t, sessionActive: false } : t))
        );
      },
      "Sesión de la mesa cerrada con éxito",
      () => {
        setTableDialogOpen(false);
        setSelectedTable(null);
      }
    );
  }

  async function handleCloseTableSessionFromList(tableId: string) {
    await runAction(
      `close-table-session-${tableId}`,
      async () => {
        await closeAdminTableSession(tableId);
        setPanelTables((prev) =>
          prev.map((t) => (t.id === tableId ? { ...t, sessionActive: false } : t))
        );
      },
      "Sesión de la mesa cerrada con éxito"
    );
  }

  function openTableQrPrint() {
    const code = tableDraft.code.trim();
    if (!code) {
      return;
    }

    window.open(`/admin/spaces/print/${encodeURIComponent(code)}`, "_blank", "noopener,noreferrer,width=900,height=1200");
  }

  async function saveArea() {
    if (areaMode === "create") {
      await runAction(
        "create-area",
        () =>
          createAdminArea({
            venueId,
            name: areaDraft.name,
            order: Number(areaDraft.order)
          }),
        "Área creada",
        () => {
          setAreaDialogOpen(false);
        }
      );
      return;
    }

    if (!selectedArea) {
      return;
    }

    await runAction(
      `update-area-${selectedArea.id}`,
      () =>
        updateAdminArea(selectedArea.id, {
          name: areaDraft.name,
          order: Number(areaDraft.order)
        }),
      "Área actualizada",
      () => {
        setAreaDialogOpen(false);
      }
    );
  }

  function openCreateAreaDialog() {
    setAreaMode("create");
    setSelectedAreaId(null);
    setAreaDraft(createAreaDraft());
    setAreaDialogOpen(true);
  }

  function openEditAreaDialog(area: AdminArea) {
    setAreaMode("edit");
    setSelectedAreaId(area.id);
    setAreaDraft(createAreaDraft(area));
    setAreaDialogOpen(true);
  }

  const summary = {
    areas: currentAreas.length,
    tables: currentTables.length,
    activeTables: currentTables.filter((table) => table.active).length,
    qrTables: currentTables.filter((table) => table.code).length
  };

  return (
    <div className="admin-content">
      {toast ? <div className="admin-toast console-toast">{toast}</div> : null}

      <section className="admin-section">
        <div className="admin-section-head admin-section-head-compact">
          <div>
            <p className="admin-section-kicker">Espacios</p>
            <h2>Áreas, mesas y QR</h2>
            <p className="admin-paragraph">Las mesas ahora siguen el mismo patrón CRUD modal del módulo de menú.</p>
          </div>
          <button className="admin-fab" type="button" onClick={openCreateTableDialog}>
            <span>+</span>
            <span className="desktop-only-text">Nueva mesa</span>
          </button>
        </div>

        <div className="admin-summary-grid admin-summary-grid-tight">
          <article className="admin-summary-card">
            <span>Áreas</span>
            <strong>{summary.areas}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Mesas</span>
            <strong>{summary.tables}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Mesas activas</span>
            <strong>{summary.activeTables}</strong>
          </article>
          <article className="admin-summary-card">
            <span>QR listos</span>
            <strong>{summary.qrTables}</strong>
          </article>
        </div>
      </section>

      <section className="admin-crud-grid admin-crud-grid-single">
        <article className="admin-crud-card">
          <div className="admin-crud-toolbar">
            <label className="admin-crud-search">
              <span>Buscar</span>
              <input
                className="admin-input"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por mesa o código"
              />
            </label>

            <label className="admin-crud-filter">
              <span>Área</span>
              <select
                className="admin-select"
                value={areaFilter}
                onChange={(event) => {
                  setAreaFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">Todas</option>
                <option value="none">Sin área</option>
                {currentAreas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-crud-filter">
              <span>Estado</span>
              <select
                className="admin-select"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as typeof statusFilter);
                  setPage(1);
                }}
              >
                <option value="all">Todos</option>
                <option value="active">Activas</option>
                <option value="inactive">Inactivas</option>
              </select>
            </label>
          </div>

          <div className="admin-table-wrap desktop-only-table">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mesa</th>
                  <th>Área</th>
                  <th>Código QR</th>
                  <th>Estado</th>
                  <th>Sesión</th>
                  <th>Registro</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pagedTables.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="admin-empty-inline">
                      No hay mesas con esos filtros.
                    </td>
                  </tr>
                ) : (
                  pagedTables.map((table) => (
                    <tr
                      key={table.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => openEditTableDialog(table)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openEditTableDialog(table);
                        }
                      }}
                    >
                      <td>
                        <strong>{table.label}</strong>
                      </td>
                      <td>{table.area ?? "Sin área"}</td>
                      <td>{table.code}</td>
                      <td>
                        <span className={`admin-status-chip ${table.active ? "is-success" : "is-muted"}`}>
                          {table.active ? "Activa" : "Inactiva"}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span>{table.sessionActive ? "Sesión abierta" : "Libre"}</span>
                          {table.sessionActive && (
                            <button
                              type="button"
                              className="admin-button admin-button-secondary"
                              style={{
                                padding: "2px 8px",
                                fontSize: "0.75rem",
                                color: "#ef4444",
                                borderColor: "#ef4444",
                                background: "transparent",
                                cursor: "pointer",
                                borderRadius: "4px"
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleCloseTableSessionFromList(table.id);
                              }}
                              disabled={saving === `close-table-session-${table.id}`}
                            >
                              {saving === `close-table-session-${table.id}` ? "..." : "Cerrar"}
                            </button>
                          )}
                        </div>
                      </td>
                      <td>{formatDateTime(table.createdAt)}</td>
                      <td className="admin-row-arrow">›</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Vista Móvil (Tarjetas) */}
          <div className="mobile-only-list admin-menu-mobile-list" style={{ marginTop: "16px" }}>
            {pagedTables.length === 0 ? (
              <div className="admin-empty-inline" style={{ padding: "32px 16px" }}>
                No hay mesas con esos filtros.
              </div>
            ) : (
              pagedTables.map((table) => (
                <div
                  key={table.id}
                  className="admin-mobile-card"
                  onClick={() => openEditTableDialog(table)}
                >
                  <div className="mobile-card-row-content">
                    <div className="mobile-card-main-info">
                      <div className="mobile-card-name-line">
                        <span className="mobile-card-name">
                          Mesa {table.label}
                        </span>
                        <span className={`admin-status-chip ${table.active ? "is-success" : "is-muted"}`} style={{ fontSize: "0.75rem", padding: "2px 6px" }}>
                          {table.active ? "Activa" : "Inactiva"}
                        </span>
                      </div>
                      
                      <div className="mobile-card-sub-line" style={{ marginTop: "4px", gap: "8px" }}>
                        <span className="mobile-card-category" style={{ background: "rgba(15, 23, 42, 0.05)", padding: "2px 6px", borderRadius: "4px" }}>
                          {table.area ?? "Sin área"}
                        </span>
                        {table.code && (
                          <span style={{ color: "#475569" }}>
                            QR: <code>{table.code}</code>
                          </span>
                        )}
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "8px" }}>
                        <span className={`admin-status-chip ${table.sessionActive ? "is-success" : "is-muted"}`} style={{ 
                          fontSize: "0.75rem", 
                          padding: "2px 6px",
                          color: table.sessionActive ? "#1e3a8a" : "#64748b",
                          background: table.sessionActive ? "#dbeafe" : "#f1f5f9"
                        }}>
                          {table.sessionActive ? "Sesión abierta" : "Libre"}
                        </span>
                        {table.sessionActive && (
                          <button
                            type="button"
                            className="admin-button"
                            style={{
                              padding: "4px 10px",
                              fontSize: "0.75rem",
                              color: "#ef4444",
                              borderColor: "#ef4444",
                              background: "rgba(239, 68, 68, 0.05)",
                              cursor: "pointer",
                              borderRadius: "6px",
                              border: "1px solid #ef4444",
                              fontWeight: 600
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleCloseTableSessionFromList(table.id);
                            }}
                            disabled={saving === `close-table-session-${table.id}`}
                          >
                            {saving === `close-table-session-${table.id}` ? "..." : "Cerrar Mesa"}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mobile-card-arrow-container">
                      <span className="mobile-card-arrow">›</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="admin-table-footer">
            <p>
              Mostrando {filteredTables.length === 0 ? 0 : (safePage - 1) * pageSize + 1} a{" "}
              {Math.min(safePage * pageSize, filteredTables.length)} de {filteredTables.length} registros
            </p>

            <div className="admin-pagination">
              <label className="admin-pagination-size">
                <span>Mostrar:</span>
                <select
                  className="admin-select"
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                >
                  {pageSizes.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>

              <div className="admin-pagination-buttons">
                <button
                  className="admin-button admin-button-secondary admin-button-small"
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={safePage <= 1}
                >
                  ‹
                </button>
                <span className="admin-pagination-current">
                  {safePage} / {totalPages}
                </span>
                <button
                  className="admin-button admin-button-secondary admin-button-small"
                  type="button"
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  disabled={safePage >= totalPages}
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </article>
      </section>

      <section className="admin-section">
        <div className="admin-section-head">
          <div>
            <p className="admin-section-kicker">Áreas</p>
            <h2>Estructura de salón</h2>
          </div>
          <button className="admin-button admin-button-primary" type="button" onClick={openCreateAreaDialog}>
            + Nueva área
          </button>
        </div>

        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Listado</p>
              <h3>Áreas registradas</h3>
            </div>
            <span className="admin-mini-chip">{currentAreas.length}</span>
          </div>

          <ul className="admin-list">
            {currentAreas.length === 0 ? (
              <li className="admin-empty-inline">Sin áreas configuradas.</li>
            ) : (
              currentAreas.map((area) => (
                <li
                  key={area.id}
                  className={`admin-list-item ${area.id === selectedArea?.id ? "is-selected" : ""}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => openEditAreaDialog(area)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openEditAreaDialog(area);
                    }
                  }}
                >
                  <div>
                    <strong>{area.name}</strong>
                    <p>{area.tablesCount} mesas · orden {area.order}</p>
                  </div>
                  <span className="admin-row-arrow">›</span>
                </li>
              ))
            )}
          </ul>
        </article>
      </section>

      {areaDialogOpen ? (
        <div className="admin-modal-backdrop" role="presentation" onClick={() => setAreaDialogOpen(false)}>
          <section
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="area-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">{areaMode === "create" ? "Nueva área" : "Editar área"}</p>
                <h3 id="area-modal-title">{areaMode === "create" ? "Crear área" : selectedArea?.name ?? "Editar área"}</h3>
                <p className="admin-paragraph">Editar áreas siempre ocurre en modal, igual que el resto del CRUD.</p>
              </div>
              <button className="admin-button admin-button-secondary" type="button" onClick={() => setAreaDialogOpen(false)}>
                Cerrar
              </button>
            </div>

            <div className="admin-detail-grid">
              <section className="admin-detail-section">
                <label className="admin-field">
                  <span>Nombre</span>
                  <input
                    className="admin-input"
                    value={areaDraft.name}
                    onChange={(event) => setAreaDraft((current) => ({ ...current, name: event.target.value }))}
                  />
                </label>

                <label className="admin-field">
                  <span>Orden</span>
                  <input
                    className="admin-input"
                    type="number"
                    value={areaDraft.order}
                    onChange={(event) => setAreaDraft((current) => ({ ...current, order: event.target.value }))}
                  />
                </label>
              </section>

              <section className="admin-detail-section">
                <div className="admin-card-head">
                  <div>
                    <p className="admin-section-kicker">Resumen</p>
                    <h4>{areaMode === "create" ? "Área nueva" : selectedArea?.name ?? "Área seleccionada"}</h4>
                  </div>
                  {selectedArea ? <span className="admin-mini-chip">{selectedArea.tablesCount} mesas</span> : null}
                </div>
                <div className="admin-empty-inline">
                  {areaMode === "create"
                    ? "Esta área se creará con la estructura y orden que definas."
                    : "Los cambios se guardan directamente desde este modal."}
                </div>
              </section>
            </div>

            <div className="admin-detail-actions">
              <button className="admin-button admin-button-secondary" type="button" onClick={() => setAreaDialogOpen(false)}>
                Cancelar
              </button>
              <button
                className="admin-button admin-button-primary"
                type="button"
                onClick={() => void saveArea()}
                disabled={saving === "create-area" || saving?.startsWith("update-area-")}
              >
                {isPending || saving === "create-area" || saving?.startsWith("update-area-")
                  ? "Guardando..."
                  : areaMode === "create"
                    ? "Crear área"
                    : "Guardar cambios"}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {tableDialogOpen ? (
        <div className="admin-modal-backdrop" role="presentation" onClick={() => setTableDialogOpen(false)}>
          <section
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="table-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">{tableMode === "create" ? "Nueva mesa" : "Editar mesa"}</p>
                <h3 id="table-modal-title">
                  {tableMode === "create" ? "Crear mesa" : selectedTable?.label ?? "Editar mesa"}
                </h3>
                <p className="admin-paragraph">Actualiza el QR, el área y el estado de publicación.</p>
              </div>
              <button className="admin-button admin-button-secondary" type="button" onClick={() => setTableDialogOpen(false)}>
                Cerrar
              </button>
            </div>

            <div className="admin-detail-grid">
              <section className="admin-detail-section">
                <label className="admin-field">
                  <span>Nombre / mesa</span>
                  <input
                    className="admin-input"
                    value={tableDraft.label}
                    onChange={(event) => setTableDraft((current) => ({ ...current, label: event.target.value }))}
                  />
                </label>

                <label className="admin-field">
                  <span>Código QR</span>
                  <input
                    className="admin-input"
                    value={tableDraft.code}
                    onChange={(event) => setTableDraft((current) => ({ ...current, code: event.target.value }))}
                  />
                </label>

                <div className="admin-qr-panel">
                  <div className="admin-qr-preview">
                    {tableQrDataUrl ? (
                      <img src={tableQrDataUrl} alt={`Código QR de ${tableDraft.label || selectedTable?.label || "la mesa"}`} />
                    ) : (
                      <div className="admin-empty-inline">Escribe o confirma el código QR para generar la imagen.</div>
                    )}
                  </div>
                  <div className="admin-qr-copy">
                    <span>Escaneable para el comensal</span>
                    <strong>{tableDraft.code || selectedTable?.code || "Sin código"}</strong>
                    <p>Este QR apunta directamente al menú público de la mesa.</p>
                  </div>
                </div>
              </section>

              <section className="admin-detail-section">
                <label className="admin-field">
                  <span>Área</span>
                  <select
                    className="admin-select"
                    value={tableDraft.areaId ?? ""}
                    onChange={(event) =>
                      setTableDraft((current) => ({
                        ...current,
                        areaId: event.target.value || null
                      }))
                    }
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
                  <span>Estado</span>
                  <select
                    className="admin-select"
                    value={tableDraft.active ? "active" : "inactive"}
                    onChange={(event) =>
                      setTableDraft((current) => ({ ...current, active: event.target.value === "active" }))
                    }
                  >
                    <option value="active">Activa</option>
                    <option value="inactive">Inactiva</option>
                  </select>
                </label>
              </section>
            </div>

            <div className="admin-detail-actions">
              {tableMode === "edit" && selectedTable ? (
                <button
                  className="admin-button admin-button-ghost"
                  type="button"
                  onClick={() => setTableDeleteDialogOpen(true)}
                >
                  Eliminar
                </button>
              ) : null}
              {tableMode === "edit" && selectedTable?.sessionActive ? (
                <button
                  className="admin-button admin-button-secondary"
                  type="button"
                  onClick={() => void closeSelectedTableSession()}
                  style={{ color: "#ef4444", borderColor: "#ef4444" }}
                >
                  Cerrar sesión
                </button>
              ) : null}
              <button className="admin-button admin-button-secondary" type="button" onClick={() => setTableDialogOpen(false)}>
                Cancelar
              </button>
              <button
                className="admin-button admin-button-secondary"
                type="button"
                onClick={openTableQrPrint}
                disabled={!tableDraft.code.trim()}
              >
                Imprimir QR
              </button>
              <button
                className="admin-button admin-button-primary"
                type="button"
                onClick={() => void saveTable()}
                disabled={saving === "create-table" || saving?.startsWith("update-table-")}
              >
                {isPending || saving === "create-table" || saving?.startsWith("update-table-")
                  ? "Guardando..."
                  : tableMode === "create"
                    ? "Crear mesa"
                    : "Guardar cambios"}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {tableDeleteDialogOpen && selectedTable ? (
        <div className="admin-modal-backdrop" role="presentation" onClick={() => setTableDeleteDialogOpen(false)}>
          <section
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="table-delete-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">Eliminar mesa</p>
                <h3 id="table-delete-modal-title">{selectedTable.label}</h3>
                <p className="admin-paragraph">Solo se puede eliminar si no tiene sesiones u órdenes activas.</p>
              </div>
            </div>

            <div className="admin-detail-actions">
              <button
                className="admin-button admin-button-secondary"
                type="button"
                onClick={() => setTableDeleteDialogOpen(false)}
              >
                Cancelar
              </button>
              <button
                className="admin-button admin-button-ghost"
                type="button"
                onClick={() => void removeSelectedTable()}
                disabled={saving === `delete-table-${selectedTable.id}`}
              >
                {saving === `delete-table-${selectedTable.id}` ? "Eliminando..." : "Eliminar mesa"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
