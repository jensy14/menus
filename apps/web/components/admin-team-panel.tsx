"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { AdminTeamMember } from "../lib/api";
import {
  createAdminTeamMember,
  deleteAdminTeamMember,
  updateAdminTeamMember
} from "../lib/api";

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

type TeamDraft = {
  venueId: string | null;
  name: string;
  email: string;
  role: AdminTeamMember["role"];
  active: boolean;
};

function formatRole(role: AdminTeamMember["role"]) {
  return roleLabels[role] ?? role;
}

function formatDate(value: string | null | undefined) {
  const date = new Date(value ?? "");
  if (Number.isNaN(date.getTime())) {
    return "Sin fecha";
  }

  return date.toLocaleDateString("es-DO", {
    timeZone: "America/Santo_Domingo",
    year: "numeric",
    month: "short",
    day: "2-digit"
  });
}

function createDraft(member?: AdminTeamMember, venueId?: string): TeamDraft {
  if (member) {
    return {
      venueId: member.venueId,
      name: member.name,
      email: member.email,
      role: member.role,
      active: member.active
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
  const router = useRouter();
  const currentTeam = team ?? [];
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | AdminTeamMember["role"]>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("edit");
  const [selectedMember, setSelectedMember] = useState<AdminTeamMember | null>(null);
  const [draft, setDraft] = useState<TeamDraft>(createDraft(undefined, venueId));

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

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

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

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

  function openCreateDialog() {
    setMode("create");
    setSelectedMember(null);
    setDraft(createDraft(undefined, venueId));
    setDeleteDialogOpen(false);
    setDialogOpen(true);
  }

  function openEditDialog(member: AdminTeamMember) {
    setMode("edit");
    setSelectedMember(member);
    setDraft(createDraft(member, venueId));
    setDeleteDialogOpen(false);
    setDialogOpen(true);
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
        "Usuario creado",
        () => {
          setDialogOpen(false);
        }
      );
      return;
    }

    if (!selectedMember) {
      return;
    }

    await runAction(
      `update-member-${selectedMember.id}`,
      () =>
        updateAdminTeamMember(selectedMember.id, {
          venueId: draft.venueId,
          name: draft.name,
          email: draft.email,
          role: draft.role,
          active: draft.active
        }),
      "Usuario actualizado",
      () => {
        setDialogOpen(false);
      }
    );
  }

  async function removeSelectedMember() {
    if (!selectedMember) {
      return;
    }

    await runAction(
      `delete-member-${selectedMember.id}`,
      () => deleteAdminTeamMember(selectedMember.id),
      "Usuario eliminado",
      () => {
        setDeleteDialogOpen(false);
        setDialogOpen(false);
        setSelectedMember(null);
      }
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
      {toast ? <div className="admin-toast console-toast">{toast}</div> : null}

      <section className="admin-section">
        <div className="admin-section-head admin-section-head-compact">
          <div>
            <p className="admin-section-kicker">Equipo</p>
            <h2>Usuarios y roles</h2>
            <p className="admin-paragraph">Listado CRUD con alta, edición y eliminación en modal.</p>
          </div>
          <button className="admin-fab" type="button" onClick={openCreateDialog}>
            <span>+</span>
            <span className="desktop-only-text">Nuevo usuario</span>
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
                      role="button"
                      tabIndex={0}
                      onClick={() => openEditDialog(member)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openEditDialog(member);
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
      </section>

      {dialogOpen ? (
        <div className="admin-modal-backdrop" role="presentation" onClick={() => setDialogOpen(false)}>
          <section
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-member-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">{mode === "create" ? "Nuevo usuario" : "Editar usuario"}</p>
                <h3 id="team-member-modal-title">
                  {mode === "create" ? "Crear usuario" : selectedMember?.name ?? "Editar usuario"}
                </h3>
                <p className="admin-paragraph">Actualiza rol, estado y datos del acceso al panel.</p>
              </div>
              <button className="admin-button admin-button-secondary" type="button" onClick={() => setDialogOpen(false)}>
                Cerrar
              </button>
            </div>

            <div className="admin-detail-grid">
              <section className="admin-detail-section">
                <label className="admin-field">
                  <span>Nombre completo</span>
                  <input
                    className="admin-input"
                    value={draft.name}
                    onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                  />
                </label>

                <label className="admin-field">
                  <span>Correo</span>
                  <input
                    className="admin-input"
                    type="email"
                    value={draft.email}
                    onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))}
                  />
                </label>
              </section>

              <section className="admin-detail-section">
                <div className="admin-field-grid">
                  <label className="admin-field">
                    <span>Rol</span>
                    <select
                      className="admin-select"
                      value={draft.role}
                      onChange={(event) =>
                        setDraft((current) => ({ ...current, role: event.target.value as AdminTeamMember["role"] }))
                      }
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
                    >
                      <option value="active">Activo</option>
                      <option value="inactive">Inactivo</option>
                    </select>
                  </label>
                </div>
              </section>
            </div>

            <div className="admin-detail-actions">
              {mode === "edit" && selectedMember ? (
                <button
                  className="admin-button admin-button-ghost"
                  type="button"
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  Eliminar
                </button>
              ) : null}
              <button className="admin-button admin-button-secondary" type="button" onClick={() => setDialogOpen(false)}>
                Cancelar
              </button>
              <button
                className="admin-button admin-button-primary"
                type="button"
                onClick={() => void saveDraft()}
                disabled={saving === "create-member" || saving?.startsWith("update-member-")}
              >
                {isPending || saving === "create-member" || saving?.startsWith("update-member-")
                  ? "Guardando..."
                  : mode === "create"
                    ? "Crear usuario"
                    : "Guardar cambios"}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {deleteDialogOpen && selectedMember ? (
        <div className="admin-modal-backdrop" role="presentation" onClick={() => setDeleteDialogOpen(false)}>
          <section
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-member-delete-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">Eliminar usuario</p>
                <h3 id="team-member-delete-title">{selectedMember.name}</h3>
                <p className="admin-paragraph">Esta acción elimina el acceso del usuario al panel.</p>
              </div>
            </div>

            <div className="admin-detail-actions">
              <button
                className="admin-button admin-button-secondary"
                type="button"
                onClick={() => setDeleteDialogOpen(false)}
              >
                Cancelar
              </button>
              <button
                className="admin-button admin-button-ghost"
                type="button"
                onClick={() => void removeSelectedMember()}
                disabled={saving === `delete-member-${selectedMember.id}`}
              >
                {saving === `delete-member-${selectedMember.id}` ? "Eliminando..." : "Eliminar usuario"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}