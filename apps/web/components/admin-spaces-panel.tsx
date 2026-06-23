"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import type { AdminArea, AdminTable } from "../lib/api";
import { createAdminArea, createAdminTable, updateAdminArea, updateAdminTable } from "../lib/api";

type AdminSpacesPanelProps = {
  venueId: string;
  areas: AdminArea[];
  tables: AdminTable[];
};

const pageSizes = [10, 25, 50, 100];

function formatDateTime(value: string | null | undefined) {
  const date = new Date(value ?? "");
  if (Number.isNaN(date.getTime())) {
    return "Sin fecha";
  }

  return date.toLocaleString("es-DO", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function getInitials(value: string) {
  return value
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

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
  const currentAreas = areas ?? [];
  const currentTables = tables ?? [];
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState("Gestiona áreas, mesas y códigos QR.");
  const [saving, setSaving] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState<"all" | string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(currentTables[0]?.id ?? null);
  const [tableMode, setTableMode] = useState<"list" | "create">("list");
  const [tableEditing, setTableEditing] = useState(false);
  const [tableDraft, setTableDraft] = useState<TableDraft>(createTableDraft(currentTables[0]));
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(currentAreas[0]?.id ?? null);
  const [areaMode, setAreaMode] = useState<"list" | "create">("list");
  const [areaEditing, setAreaEditing] = useState(false);
  const [areaDraft, setAreaDraft] = useState<AreaDraft>(createAreaDraft(currentAreas[0]));

  useEffect(() => {
    if (tableMode === "create") {
      setTableDraft(createTableDraft());
      setTableEditing(true);
      return;
    }

    const selected = currentTables.find((table) => table.id === selectedTableId) ?? currentTables[0];
    if (selected) {
      setSelectedTableId(selected.id);
      setTableDraft(createTableDraft(selected));
      setTableEditing(false);
    }
  }, [currentTables, selectedTableId, tableMode]);

  useEffect(() => {
    if (areaMode === "create") {
      setAreaDraft(createAreaDraft());
      setAreaEditing(true);
      return;
    }

    const selected = currentAreas.find((area) => area.id === selectedAreaId) ?? currentAreas[0];
    if (selected) {
      setSelectedAreaId(selected.id);
      setAreaDraft(createAreaDraft(selected));
      setAreaEditing(false);
    }
  }, [areaMode, currentAreas, selectedAreaId]);

  const filteredTables = useMemo(() => {
    const term = search.trim().toLowerCase();
    return currentTables.filter((table) => {
      const matchesSearch =
        term.length === 0 ||
        table.label.toLowerCase().includes(term) ||
        table.code.toLowerCase().includes(term);
      const matchesArea = areaFilter === "all" || (areaFilter === "none" ? table.areaId === null : table.areaId === areaFilter);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? table.active : !table.active);
      return matchesSearch && matchesArea && matchesStatus;
    });
  }, [areaFilter, currentTables, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTables.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTables = filteredTables.slice((safePage - 1) * pageSize, safePage * pageSize);
  const selectedTable = tableMode === "create" ? null : currentTables.find((table) => table.id === selectedTableId) ?? filteredTables[0] ?? null;
  const selectedArea = areaMode === "create" ? null : currentAreas.find((area) => area.id === selectedAreaId) ?? currentAreas[0] ?? null;

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  useEffect(() => {
    if (tableMode === "list" && filteredTables.length > 0 && !filteredTables.some((table) => table.id === selectedTableId)) {
      setSelectedTableId(filteredTables[0].id);
    }
  }, [filteredTables, selectedTableId, tableMode]);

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
        "Mesa creada"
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
      "Mesa actualizada"
    );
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
        "Área creada"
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
      "Área actualizada"
    );
  }

  const summary = {
    areas: currentAreas.length,
    tables: currentTables.length,
    activeTables: currentTables.filter((table) => table.active).length,
    qrTables: currentTables.filter((table) => table.code).length
  };

  return (
    <div className="admin-content">
      <section className="admin-section">
        <div className="admin-section-head admin-section-head-compact">
          <div>
            <p className="admin-section-kicker">Espacios</p>
            <h2>Áreas, mesas y QR</h2>
            <p className="admin-paragraph">Las mesas se administran como un CRUD profesional con detalle editable.</p>
          </div>
          <button
            className="admin-fab"
            type="button"
            onClick={() => {
              setTableMode("create");
              setTableDraft(createTableDraft());
              setSelectedTableId(null);
              setTableEditing(true);
            }}
          >
            <span>+</span>
            Nueva mesa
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

      <section className="admin-crud-grid">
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

          <div className="admin-table-wrap">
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
                      className={table.id === selectedTable?.id ? "is-selected" : ""}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setTableMode("list");
                        setSelectedTableId(table.id);
                        setTableDraft(createTableDraft(table));
                        setTableEditing(false);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setTableMode("list");
                          setSelectedTableId(table.id);
                          setTableDraft(createTableDraft(table));
                          setTableEditing(false);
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
                      <td>{table.sessionActive ? "Sesión abierta" : "Libre"}</td>
                      <td>{formatDateTime(table.createdAt)}</td>
                      <td className="admin-row-arrow">›</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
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

        <article className="admin-crud-detail">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">{tableMode === "create" ? "Nueva mesa" : "Detalle"}</p>
              <h3>{tableMode === "create" ? "Crear mesa" : selectedTable?.label ?? "Selecciona una mesa"}</h3>
              <p className="admin-paragraph">El detalle concentra edición, estado y contexto operativo.</p>
            </div>
            <div className="admin-detail-actions">
              <button
                className={`admin-button ${areaMode === "list" ? "admin-button-secondary" : "admin-button-primary"}`}
                type="button"
                onClick={() => setAreaMode("list")}
              >
                Áreas
              </button>
              <button
                className={`admin-button ${areaMode === "create" ? "admin-button-primary" : "admin-button-secondary"}`}
                type="button"
                onClick={() => {
                  setAreaMode("create");
                  setAreaDraft(createAreaDraft());
                  setSelectedAreaId(null);
                  setAreaEditing(true);
                }}
              >
                + Área
              </button>
            </div>
          </div>

          {selectedTable || tableMode === "create" ? (
            <>
              <div className="admin-detail-hero">
                <div className="admin-avatar admin-avatar-large">{getInitials(tableDraft.label || selectedTable?.label || "M")}</div>
                <div>
                  <strong>{tableDraft.label || selectedTable?.label || "Nueva mesa"}</strong>
                  <p>{tableDraft.code || selectedTable?.code || "Sin código aún"}</p>
                  <p>{selectedTable ? `Creada ${formatDateTime(selectedTable.createdAt)}` : "Borrador nuevo"}</p>
                </div>
                <div className="admin-detail-actions">
                  {!tableEditing ? (
                    <>
                      <button className="admin-button admin-button-secondary" type="button" onClick={() => setTableEditing(true)}>
                        Editar
                      </button>
                      <button
                        className="admin-button admin-button-ghost"
                        type="button"
                        onClick={() => {
                          setTableDraft((current) => ({ ...current, active: !selectedTable?.active }));
                          setTableEditing(true);
                        }}
                      >
                        {selectedTable?.active ? "Anular" : "Activar"}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="admin-button admin-button-secondary"
                        type="button"
                        onClick={() => {
                          if (tableMode === "create") {
                            setTableDraft(createTableDraft());
                          } else if (selectedTable) {
                            setTableDraft(createTableDraft(selectedTable));
                            setTableEditing(false);
                          }
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        className="admin-button admin-button-primary"
                        type="button"
                        onClick={() => void saveTable()}
                        disabled={saving === "create-table" || saving?.startsWith("update-table-")}
                      >
                        {isPending || saving === "create-table" || saving?.startsWith("update-table-")
                          ? "Guardando..."
                          : "Guardar cambios"}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="admin-detail-grid">
                <section className="admin-detail-section">
                  <div className="admin-card-head">
                    <div>
                      <p className="admin-section-kicker">Información general</p>
                      <h4>Datos de la mesa</h4>
                    </div>
                  </div>

                  <label className="admin-field">
                    <span>Nombre / mesa</span>
                    <input
                      className="admin-input"
                      value={tableDraft.label}
                      onChange={(event) => setTableDraft((current) => ({ ...current, label: event.target.value }))}
                      disabled={!tableEditing}
                    />
                  </label>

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
                      disabled={!tableEditing}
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
                      value={tableDraft.code}
                      onChange={(event) => setTableDraft((current) => ({ ...current, code: event.target.value }))}
                      disabled={!tableEditing}
                    />
                  </label>
                </section>

                <section className="admin-detail-section">
                  <div className="admin-card-head">
                    <div>
                      <p className="admin-section-kicker">Resumen</p>
                      <h4>Estado y sesión</h4>
                    </div>
                  </div>

                  <div className="admin-field-grid">
                    <label className="admin-field">
                      <span>Estado</span>
                      <select
                        className="admin-select"
                        value={tableDraft.active ? "active" : "inactive"}
                        onChange={(event) =>
                          setTableDraft((current) => ({ ...current, active: event.target.value === "active" }))
                        }
                        disabled={!tableEditing}
                      >
                        <option value="active">Activa</option>
                        <option value="inactive">Inactiva</option>
                      </select>
                    </label>

                    <label className="admin-field">
                      <span>Sesión</span>
                      <input className="admin-input" value={selectedTable?.sessionActive ? "Abierta" : "Libre"} disabled />
                    </label>
                  </div>

                  <dl className="admin-detail-summary">
                    <div>
                      <dt>Área actual</dt>
                      <dd>{selectedTable?.area ?? "Sin área"}</dd>
                    </div>
                    <div>
                      <dt>Creada</dt>
                      <dd>{selectedTable ? formatDateTime(selectedTable.createdAt) : "Pendiente"}</dd>
                    </div>
                    <div>
                      <dt>Actualizada</dt>
                      <dd>{selectedTable ? formatDateTime(selectedTable.updatedAt) : "Pendiente"}</dd>
                    </div>
                    <div>
                      <dt>QR</dt>
                      <dd>{tableDraft.code || selectedTable?.code || "Sin código"}</dd>
                    </div>
                  </dl>
                </section>
              </div>

              <section className="admin-detail-history">
                <div className="admin-card-head">
                  <div>
                    <p className="admin-section-kicker">Historial</p>
                    <h4>Auditoría visual</h4>
                  </div>
                </div>
                <div className="admin-timeline">
                  <article>
                    <strong>Creada</strong>
                    <p>{selectedTable ? formatDateTime(selectedTable.createdAt) : "Pendiente"}</p>
                  </article>
                  <article>
                    <strong>Actualizada</strong>
                    <p>{selectedTable ? formatDateTime(selectedTable.updatedAt) : "Pendiente"}</p>
                  </article>
                </div>
              </section>
            </>
          ) : (
            <div className="admin-empty-inline">Selecciona una mesa o crea una nueva.</div>
          )}
        </article>
      </section>

      <section className="admin-section">
        <div className="admin-section-head">
          <div>
            <p className="admin-section-kicker">Áreas</p>
            <h2>Estructura de salón</h2>
          </div>
          <button
            className="admin-button admin-button-primary"
            type="button"
            onClick={() => {
              setAreaMode("create");
              setAreaDraft(createAreaDraft());
              setSelectedAreaId(null);
              setAreaEditing(true);
            }}
          >
            + Nueva área
          </button>
        </div>

        <div className="admin-dual-grid">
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
                    onClick={() => {
                      setAreaMode("list");
                      setSelectedAreaId(area.id);
                      setAreaDraft(createAreaDraft(area));
                      setAreaEditing(false);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setAreaMode("list");
                        setSelectedAreaId(area.id);
                        setAreaDraft(createAreaDraft(area));
                        setAreaEditing(false);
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

          <article className="admin-card admin-form">
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">{areaMode === "create" ? "Nueva área" : "Detalle"}</p>
                <h3>{areaMode === "create" ? "Crear área" : selectedArea?.name ?? "Selecciona un área"}</h3>
              </div>
              {selectedArea ? <span className="admin-mini-chip">{selectedArea.tablesCount} mesas</span> : null}
            </div>

            {selectedArea || areaMode === "create" ? (
              <>
                <label className="admin-field">
                  <span>Nombre</span>
                  <input
                    className="admin-input"
                    value={areaDraft.name}
                    onChange={(event) => setAreaDraft((current) => ({ ...current, name: event.target.value }))}
                    disabled={!areaEditing}
                  />
                </label>

                <label className="admin-field">
                  <span>Orden</span>
                  <input
                    className="admin-input"
                    type="number"
                    value={areaDraft.order}
                    onChange={(event) => setAreaDraft((current) => ({ ...current, order: event.target.value }))}
                    disabled={!areaEditing}
                  />
                </label>

                <div className="admin-detail-actions">
                  {!areaEditing ? (
                    <button className="admin-button admin-button-secondary" type="button" onClick={() => setAreaEditing(true)}>
                      Editar
                    </button>
                  ) : (
                    <>
                      <button
                        className="admin-button admin-button-secondary"
                        type="button"
                        onClick={() => {
                          if (areaMode === "create") {
                            setAreaDraft(createAreaDraft());
                          } else if (selectedArea) {
                            setAreaDraft(createAreaDraft(selectedArea));
                            setAreaEditing(false);
                          }
                        }}
                      >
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
                          : "Guardar cambios"}
                      </button>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="admin-empty-inline">Selecciona un área o crea una nueva.</div>
            )}
          </article>
        </div>
      </section>
    </div>
  );
}
