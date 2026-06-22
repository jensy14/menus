"use client";

import { useEffect, useState, useTransition } from "react";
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

function formatRole(role: AdminTeamMember["role"]) {
  return roleLabels[role] ?? role;
}

export function AdminTeamPanel({ venueId, team }: AdminTeamPanelProps) {
  const currentTeam = team ?? [];
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState("Gestión de usuarios y roles.");
  const [saving, setSaving] = useState<string | null>(null);
  const [memberForm, setMemberForm] = useState({
    venueId,
    name: "",
    email: "",
    role: "manager" as AdminTeamMember["role"]
  });

  useEffect(() => {
    setMemberForm((current) => ({ ...current, venueId }));
  }, [venueId]);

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
            <p className="admin-section-kicker">Equipo</p>
            <h2>Usuarios y roles</h2>
          </div>
          <span className="admin-status-chip">{toast}</span>
        </div>

        <div className="admin-summary-grid admin-summary-grid-tight">
          <article className="admin-summary-card">
            <span>Miembros</span>
            <strong>{currentTeam.length}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Activos</span>
            <strong>{currentTeam.filter((member) => member.active).length}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Cocina</span>
            <strong>{currentTeam.filter((member) => member.role === "kitchen").length}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Meseros</span>
            <strong>{currentTeam.filter((member) => member.role === "waiter").length}</strong>
          </article>
        </div>
      </section>

      <section className="admin-dual-grid">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Listado</p>
              <h3>Usuarios creados</h3>
            </div>
            <span className="admin-mini-chip">{currentTeam.length}</span>
          </div>

          <ul className="admin-list">
            {currentTeam.length === 0 ? (
              <li className="admin-empty-inline">Aún no hay usuarios creados para este scope.</li>
            ) : (
              currentTeam.map((member) => (
                <li key={member.id} className="admin-list-item">
                  <div>
                    <strong>{member.name}</strong>
                    <p>{member.email} · {formatRole(member.role)}</p>
                  </div>
                  <button
                    className={`admin-mini-chip ${member.active ? "is-success" : "is-muted"}`}
                    type="button"
                    onClick={() =>
                      void runAction(
                        `toggle-${member.id}`,
                        () =>
                          updateAdminTeamMember(member.id, {
                            active: !member.active
                          }),
                        member.active ? "Usuario desactivado" : "Usuario activado"
                      )
                    }
                    disabled={saving === `toggle-${member.id}`}
                  >
                    {member.active ? "Activo" : "Inactivo"}
                  </button>
                </li>
              ))
            )}
          </ul>
        </article>

        <form
          className="admin-card admin-form"
          onSubmit={(event) => {
            event.preventDefault();
            void runAction(
              "create-member",
              () =>
                createAdminTeamMember({
                  venueId,
                  name: memberForm.name,
                  email: memberForm.email,
                  role: memberForm.role
                }),
              "Usuario creado"
            );
          }}
        >
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Nuevo usuario</p>
              <h3>Asignar acceso</h3>
            </div>
          </div>

          <label className="admin-field">
            <span>Nombre</span>
            <input
              className="admin-input"
              value={memberForm.name}
              onChange={(event) => setMemberForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="María Pérez"
              required
            />
          </label>

          <label className="admin-field">
            <span>Correo</span>
            <input
              className="admin-input"
              type="email"
              value={memberForm.email}
              onChange={(event) => setMemberForm((current) => ({ ...current, email: event.target.value }))}
              placeholder="maria@botana.com.do"
              required
            />
          </label>

          <label className="admin-field">
            <span>Rol</span>
            <select
              className="admin-select"
              value={memberForm.role}
              onChange={(event) =>
                setMemberForm((current) => ({ ...current, role: event.target.value as AdminTeamMember["role"] }))
              }
            >
              <option value="manager">Gerencia</option>
              <option value="kitchen">Cocina</option>
              <option value="waiter">Mesero</option>
              <option value="cashier">Caja</option>
              <option value="analyst">Analista</option>
              <option value="owner">Dueño</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </label>

          <button className="admin-button admin-button-primary" type="submit" disabled={saving === "create-member"}>
            {saving === "create-member" ? "Guardando..." : "Crear usuario"}
          </button>
        </form>
      </section>
    </div>
  );
}
