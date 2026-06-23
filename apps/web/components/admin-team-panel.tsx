"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import type { AdminTeamMember } from "../lib/api";
import { createAdminTeamMember, updateAdminTeamMember } from "../lib/api";

type AdminTeamPanelProps = {
  venueId: string;
  team: AdminTeamMember[];
};

const roleLabels: Record<AdminTeamMember["role"], string> = {
  super_admin: "Super Admin",
  owner: "Dueño",
  manager: "Gerencia",
  kitchen: "Cocina",
  waiter: "Mesero",
  cashier: "Caja",
  analyst: "Analista"
};

const pageSizes = [10, 25, 50, 100];

function formatRole(role: AdminTeamMember["role"]) {
  return roleLabels[role] ?? role;
}

function formatDate(value: string | null | undefined) {
  const date = new Date(value ?? "");
  if (Number.isNaN(date.getTime())) {
    return "Sin fecha";
  }

  return date.toLocaleDateString("es-DO", {
    year: "numeric",
    month: "short",
    day: "2-digit"
  });
}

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

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

type TeamDraft = {
  venueId: string | null;
  name: string;
  email: string;
  role: AdminTeamMember["role"];
  active: boolean;
};

function createDraft(teamMember?: AdminTeamMember, venueId?: string): TeamDraft {
  if (teamMember) {
    return {
      venueId: teamMember.venueId,
      name: teamMember.name,
      email: teamMember.email,
      role: teamMember.role,
      active: teamMember.active
    };
  }

  return {
    venueId: venueId ?? null,
    name: "",
    email: "",
    role: "manager",
    active: true
  };
}

export function AdminTeamPanel({ venueId, team }: AdminTeamPanelProps) {
  const currentTeam = team ?? [];
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState("Gestiona usuarios, roles y accesos.");
  const [saving, setSaving] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | AdminTeamMember["role"]>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState<"list" | "create">("list");
  const [selectedId, setSelectedId] = useState<string | null>(currentTeam[0]?.id ?? null);
  const [draft, setDraft] = useState<TeamDraft>(createDraft(currentTeam[0], venueId));
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (mode === "create") {
      setDraft(createDraft(undefined, venueId));
      setIsEditing(true);
      return;
    }

    const selected = currentTeam.find((member) => member.id === selectedId) ?? currentTeam[0];
    if (selected) {
      setSelectedId(selected.id);
      setDraft(createDraft(selected, venueId));
      setIsEditing(false);
    }
  }, [currentTeam, mode, selectedId, venueId]);

  const filteredTeam = useMemo(() => {
    const term = search.trim().toLowerCase();

    return currentTeam.filter((member) => {
      const matchesSearch =
        term.length === 0 ||
        member.name.toLowerCase().includes(term) ||
        member.email.toLowerCase().includes(term);
      const matchesRole = roleFilter === "all" || member.role === roleFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? member.active : !member.active);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [currentTeam, roleFilter, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTeam.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTeam = filteredTeam.slice((safePage - 1) * pageSize, safePage * pageSize);
  const selectedMember =
    mode === "create" ? null : currentTeam.find((member) => member.id === selectedId) ?? filteredTeam[0] ?? null;

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  useEffect(() => {
    if (mode === "list" && filteredTeam.length > 0 && !filteredTeam.some((member) => member.id === selectedId)) {
      setSelectedId(filteredTeam[0].id);
    }
  }, [filteredTeam, mode, selectedId]);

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

  async function saveDraft() {
    if (mode === "create") {
      await runAction(
        "create-member",
        () =>
          createAdminTeamMember({
            venueId: draft.venueId,
            name: draft.name,
            email: draft.email,
            role: draft.role,
            active: draft.active
          }),
        "Usuario creado"
      );
      return;
    }

    if (!selectedMember) {
      return;
    }

    await runAction(
      `update-${selectedMember.id}`,
      () =>
        updateAdminTeamMember(selectedMember.id, {
          venueId: draft.venueId,
          name: draft.name,
          email: draft.email,
          role: draft.role,
          active: draft.active
        }),
      "Usuario actualizado"
    );
  }

  const summary = {
    members: currentTeam.length,
    active: currentTeam.filter((member) => member.active).length,
    kitchen: currentTeam.filter((member) => member.role === "kitchen").length,
    waiters: currentTeam.filter((member) => member.role === "waiter").length
  };

  return (
    <div className="admin-content">
      <section className="admin-section">
        <div className="admin-section-head admin-section-head-compact">
          <div>
            <p className="admin-section-kicker">Equipo</p>
            <h2>Usuarios y roles</h2>
            <p className="admin-paragraph">Tabla profesional con búsqueda, filtros, paginación y detalle editable.</p>
          </div>
          <button
            className="admin-fab"
            type="button"
            onClick={() => {
              setMode("create");
              setDraft(createDraft(undefined, venueId));
              setSelectedId(null);
              setIsEditing(true);
            }}
          >
            <span>+</span>
            Nuevo usuario
          </button>
        </div>

        <div className="admin-summary-grid admin-summary-grid-tight">
          <article className="admin-summary-card">
            <span>Miembros</span>
            <strong>{summary.members}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Activos</span>
            <strong>{summary.active}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Cocina</span>
            <strong>{summary.kitchen}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Meseros</span>
            <strong>{summary.waiters}</strong>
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
                placeholder="Buscar por nombre o correo"
              />
            </label>

            <label className="admin-crud-filter">
              <span>Rol</span>
              <select
                className="admin-select"
                value={roleFilter}
                onChange={(event) => {
                  setRoleFilter(event.target.value as typeof roleFilter);
                  setPage(1);
                }}
              >
                <option value="all">Todos</option>
                {Object.entries(roleLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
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
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
              </select>
            </label>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Registro</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pagedTeam.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="admin-empty-inline">
                      No hay usuarios con esos filtros.
                    </td>
                  </tr>
                ) : (
                  pagedTeam.map((member) => (
                    <tr
                      key={member.id}
                      className={member.id === selectedMember?.id ? "is-selected" : ""}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setMode("list");
                        setSelectedId(member.id);
                        setDraft(createDraft(member, venueId));
                        setIsEditing(false);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setMode("list");
                          setSelectedId(member.id);
                          setDraft(createDraft(member, venueId));
                          setIsEditing(false);
                        }
                      }}
                    >
                      <td>
                        <strong>{member.name}</strong>
                      </td>
                      <td>{member.email}</td>
                      <td>{formatRole(member.role)}</td>
                      <td>
                        <span className={`admin-status-chip ${member.active ? "is-success" : "is-muted"}`}>
                          {member.active ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td>{formatDate(member.createdAt)}</td>
                      <td className="admin-row-arrow">›</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="admin-table-footer">
            <p>
              Mostrando {filteredTeam.length === 0 ? 0 : (safePage - 1) * pageSize + 1} a{" "}
              {Math.min(safePage * pageSize, filteredTeam.length)} de {filteredTeam.length} registros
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
              <p className="admin-section-kicker">{mode === "create" ? "Nuevo usuario" : "Detalle"}</p>
              <h3>{mode === "create" ? "Crear usuario" : selectedMember?.name ?? "Selecciona un usuario"}</h3>
              <p className="admin-paragraph">
                {mode === "create"
                  ? "Asigna permisos al nuevo miembro del panel."
                  : "Las acciones viven aquí, no en la tabla."}
              </p>
            </div>

            {selectedMember ? (
              <span className={`admin-status-chip ${selectedMember.active ? "is-success" : "is-muted"}`}>
                {selectedMember.active ? "Activo" : "Inactivo"}
              </span>
            ) : null}
          </div>

          {selectedMember || mode === "create" ? (
            <>
              <div className="admin-detail-hero">
                <div className="admin-avatar admin-avatar-large">{getInitials((draft.name || selectedMember?.name) ?? "U")}</div>
                <div>
                  <strong>{draft.name || selectedMember?.name || "Nuevo usuario"}</strong>
                  <p>{draft.email || selectedMember?.email || "Sin correo todavía"}</p>
                  <p>{mode === "create" ? "Modo creación" : `Registrado ${formatDate(selectedMember?.createdAt ?? "")}`}</p>
                </div>
                <div className="admin-detail-actions">
                  {!isEditing ? (
                    <>
                      <button className="admin-button admin-button-secondary" type="button" onClick={() => setIsEditing(true)}>
                        Editar
                      </button>
                      {selectedMember ? (
                        <button
                          className="admin-button admin-button-ghost"
                          type="button"
                          onClick={() => {
                            setDraft((current) => ({ ...current, active: !selectedMember.active }));
                            setIsEditing(true);
                          }}
                        >
                          {selectedMember.active ? "Anular" : "Reactivar"}
                        </button>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <button
                        className="admin-button admin-button-secondary"
                        type="button"
                        onClick={() => {
                          if (mode === "create") {
                            setDraft(createDraft(undefined, venueId));
                          } else if (selectedMember) {
                            setDraft(createDraft(selectedMember, venueId));
                            setIsEditing(false);
                          }
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        className="admin-button admin-button-primary"
                        type="button"
                        onClick={() => void saveDraft()}
                        disabled={saving === "create-member" || saving?.startsWith("update-")}
                      >
                        {isPending || saving === "create-member" || saving?.startsWith("update-")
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
                      <h4>Datos del usuario</h4>
                    </div>
                  </div>

                  <label className="admin-field">
                    <span>Nombre completo</span>
                    <input
                      className="admin-input"
                      value={draft.name}
                      onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                      disabled={!isEditing}
                    />
                  </label>

                  <label className="admin-field">
                    <span>Correo</span>
                    <input
                      className="admin-input"
                      type="email"
                      value={draft.email}
                      onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))}
                      disabled={!isEditing}
                    />
                  </label>

                  <div className="admin-field-grid">
                    <label className="admin-field">
                      <span>Rol</span>
                      <select
                        className="admin-select"
                        value={draft.role}
                        onChange={(event) =>
                          setDraft((current) => ({ ...current, role: event.target.value as AdminTeamMember["role"] }))
                        }
                        disabled={!isEditing}
                      >
                        {Object.entries(roleLabels).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="admin-field">
                      <span>Estado</span>
                      <select
                        className="admin-select"
                        value={draft.active ? "active" : "inactive"}
                        onChange={(event) =>
                          setDraft((current) => ({ ...current, active: event.target.value === "active" }))
                        }
                        disabled={!isEditing}
                      >
                        <option value="active">Activo</option>
                        <option value="inactive">Inactivo</option>
                      </select>
                    </label>
                  </div>

                  <label className="admin-field">
                    <span>Alcance</span>
                    <input
                      className="admin-input"
                      value={draft.venueId ?? "Global / super admin"}
                      disabled
                    />
                  </label>
                </section>

                <section className="admin-detail-section">
                  <div className="admin-card-head">
                    <div>
                      <p className="admin-section-kicker">Resumen</p>
                      <h4>Contexto del registro</h4>
                    </div>
                  </div>

                  <dl className="admin-detail-summary">
                    <div>
                      <dt>Estado actual</dt>
                      <dd>{draft.active ? "Activo" : "Inactivo"}</dd>
                    </div>
                    <div>
                      <dt>Rol</dt>
                      <dd>{formatRole(draft.role)}</dd>
                    </div>
                    <div>
                      <dt>Creado</dt>
                      <dd>{selectedMember ? formatDateTime(selectedMember.createdAt) : "Nuevo"}</dd>
                    </div>
                    <div>
                      <dt>Actualizado</dt>
                      <dd>{selectedMember ? formatDateTime(selectedMember.updatedAt) : "Pendiente"}</dd>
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
                    <strong>{selectedMember ? "Registro creado" : "Borrador"}</strong>
                    <p>{selectedMember ? formatDateTime(selectedMember.createdAt) : "Todavía no se ha guardado."}</p>
                  </article>
                  <article>
                    <strong>Última actualización</strong>
                    <p>{selectedMember ? formatDateTime(selectedMember.updatedAt) : "Pendiente de guardar."}</p>
                  </article>
                </div>
              </section>
            </>
          ) : (
            <div className="admin-empty-inline">Selecciona un usuario o crea uno nuevo.</div>
          )}
        </article>
      </section>
    </div>
  );
}
