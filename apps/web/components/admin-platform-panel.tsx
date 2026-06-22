"use client";

import { useEffect, useState, useTransition } from "react";
import type { AdminPlatformResponse } from "../lib/api";
import {
  createAdminSubscription,
  createAdminTenant,
  createAdminVenue
} from "../lib/api";

type AdminPlatformPanelProps = {
  data: AdminPlatformResponse;
};

function formatDate(value: string | null) {
  if (!value) {
    return "Sin fecha";
  }

  return new Date(value).toLocaleDateString("es-DO", {
    year: "numeric",
    month: "short",
    day: "2-digit"
  });
}

export function AdminPlatformPanel({ data }: AdminPlatformPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState("Gestiona tenants, venues y suscripciones.");
  const [saving, setSaving] = useState<string | null>(null);
  const [tenantForm, setTenantForm] = useState({
    name: "",
    slug: ""
  });
  const [venueForm, setVenueForm] = useState({
    tenantId: data.tenants[0]?.id ?? "",
    parentId: "",
    kind: "restaurant" as "restaurant" | "foodpark",
    name: "",
    city: "Santo Domingo"
  });
  const [subscriptionForm, setSubscriptionForm] = useState({
    tenantId: data.tenants[0]?.id ?? "",
    plan: "starter",
    status: "active",
    startsAt: "",
    endsAt: ""
  });

  useEffect(() => {
    const tenantId = data.tenants[0]?.id ?? "";
    setVenueForm((current) => ({
      ...current,
      tenantId: current.tenantId || tenantId
    }));
    setSubscriptionForm((current) => ({
      ...current,
      tenantId: current.tenantId || tenantId
    }));
  }, [data.tenants]);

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
            <p className="admin-section-kicker">SaaS</p>
            <h2>Plataforma y gobierno</h2>
          </div>
          <span className="admin-status-chip">{toast}</span>
        </div>

        <div className="admin-summary-grid admin-summary-grid-tight">
          <article className="admin-summary-card">
            <span>Tenants</span>
            <strong>{data.metrics.tenantsCount}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Venues</span>
            <strong>{data.metrics.venuesCount}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Restaurantes</span>
            <strong>{data.metrics.restaurantsCount}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Food parks</span>
            <strong>{data.metrics.foodparksCount}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Suscripciones activas</span>
            <strong>{data.metrics.activeSubscriptionsCount}</strong>
          </article>
        </div>
      </section>

      <section className="admin-dual-grid">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Tenants</p>
              <h3>Empresas y grupos</h3>
            </div>
            <span className="admin-mini-chip">{data.tenants.length}</span>
          </div>

          <ul className="admin-list">
            {data.tenants.length === 0 ? (
              <li className="admin-empty-inline">Todavía no hay tenants creados.</li>
            ) : (
              data.tenants.map((tenant) => (
                <li key={tenant.id} className="admin-list-item">
                  <div>
                    <strong>{tenant.name}</strong>
                    <p>{tenant.slug} · {tenant.venuesCount} venues · {tenant.subscriptionsCount} suscripciones</p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </article>

        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Venues</p>
              <h3>Restaurantes y food parks</h3>
            </div>
            <span className="admin-mini-chip">{data.venues.length}</span>
          </div>

          <ul className="admin-list">
            {data.venues.length === 0 ? (
              <li className="admin-empty-inline">Todavía no hay venues creados.</li>
            ) : (
              data.venues.slice(0, 6).map((venue) => (
                <li key={venue.id} className="admin-list-item">
                  <div>
                    <strong>{venue.name}</strong>
                    <p>
                      {venue.kind} · {venue.city ?? "Sin ciudad"} · {venue.tenantName}
                    </p>
                    <p>
                      {venue.parentName ? `Padre: ${venue.parentName} · ` : ""}
                      {venue.tablesCount} mesas · {venue.menuItemsCount} platos · {venue.teamMembersCount} usuarios
                    </p>
                  </div>
                  <span className="admin-mini-chip">{venue.areasCount} áreas</span>
                </li>
              ))
            )}
          </ul>
        </article>
      </section>

      <section className="admin-dual-grid">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Suscripciones</p>
              <h3>Planes activos</h3>
            </div>
            <span className="admin-mini-chip">{data.subscriptions.length}</span>
          </div>

          <ul className="admin-list">
            {data.subscriptions.length === 0 ? (
              <li className="admin-empty-inline">Sin suscripciones registradas.</li>
            ) : (
              data.subscriptions.map((subscription) => (
                <li key={subscription.id} className="admin-list-item">
                  <div>
                    <strong>{subscription.plan}</strong>
                    <p>{subscription.tenantName} · {subscription.status}</p>
                    <p>{formatDate(subscription.startsAt)} - {formatDate(subscription.endsAt)}</p>
                  </div>
                  <span className="admin-mini-chip">{subscription.status}</span>
                </li>
              ))
            )}
          </ul>
        </article>

        <div className="admin-stack">
          <form
            className="admin-card admin-form"
            onSubmit={(event) => {
              event.preventDefault();
              void runAction(
                "create-tenant",
                () => createAdminTenant({ name: tenantForm.name, slug: tenantForm.slug || undefined }),
                "Tenant creado"
              );
            }}
          >
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">Nuevo tenant</p>
                <h3>Crear empresa</h3>
              </div>
            </div>

            <label className="admin-field">
              <span>Nombre</span>
              <input
                className="admin-input"
                value={tenantForm.name}
                onChange={(event) => setTenantForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Botana Group"
                required
              />
            </label>

            <label className="admin-field">
              <span>Slug</span>
              <input
                className="admin-input"
                value={tenantForm.slug}
                onChange={(event) => setTenantForm((current) => ({ ...current, slug: event.target.value }))}
                placeholder="botana-group"
              />
            </label>

            <button className="admin-button admin-button-primary" type="submit" disabled={saving === "create-tenant"}>
              {saving === "create-tenant" ? "Guardando..." : "Crear tenant"}
            </button>
          </form>

          <form
            className="admin-card admin-form"
            onSubmit={(event) => {
              event.preventDefault();
              void runAction(
                "create-venue",
                () =>
                  createAdminVenue({
                    tenantId: venueForm.tenantId,
                    parentId: venueForm.parentId || null,
                    kind: venueForm.kind,
                    name: venueForm.name,
                    city: venueForm.city || null
                  }),
                "Venue creado"
              );
            }}
          >
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">Nuevo venue</p>
                <h3>Restaurante o food park</h3>
              </div>
            </div>

            <label className="admin-field">
              <span>Tenant</span>
              <select
                className="admin-select"
                value={venueForm.tenantId}
                onChange={(event) => setVenueForm((current) => ({ ...current, tenantId: event.target.value }))}
                required
              >
                <option value="">Selecciona un tenant</option>
                {data.tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="admin-field-grid">
              <label className="admin-field">
                <span>Tipo</span>
                <select
                  className="admin-select"
                  value={venueForm.kind}
                  onChange={(event) =>
                    setVenueForm((current) => ({ ...current, kind: event.target.value as "restaurant" | "foodpark" }))
                  }
                >
                  <option value="restaurant">Restaurante</option>
                  <option value="foodpark">Food park</option>
                </select>
              </label>

              <label className="admin-field">
                <span>Ciudad</span>
                <input
                  className="admin-input"
                  value={venueForm.city}
                  onChange={(event) => setVenueForm((current) => ({ ...current, city: event.target.value }))}
                  placeholder="Santo Domingo"
                />
              </label>
            </div>

            <label className="admin-field">
              <span>Padre</span>
              <select
                className="admin-select"
                value={venueForm.parentId}
                onChange={(event) => setVenueForm((current) => ({ ...current, parentId: event.target.value }))}
              >
                <option value="">Sin padre</option>
                {data.venues.map((venue) => (
                  <option key={venue.id} value={venue.id}>
                    {venue.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              <span>Nombre</span>
              <input
                className="admin-input"
                value={venueForm.name}
                onChange={(event) => setVenueForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Empanadas Artesanales Botana"
                required
              />
            </label>

            <button className="admin-button admin-button-primary" type="submit" disabled={saving === "create-venue"}>
              {saving === "create-venue" ? "Guardando..." : "Crear venue"}
            </button>
          </form>

          <form
            className="admin-card admin-form"
            onSubmit={(event) => {
              event.preventDefault();
              void runAction(
                "create-subscription",
                () =>
                  createAdminSubscription({
                    tenantId: subscriptionForm.tenantId,
                    plan: subscriptionForm.plan,
                    status: subscriptionForm.status,
                    startsAt: subscriptionForm.startsAt || null,
                    endsAt: subscriptionForm.endsAt || null
                  }),
                "Suscripción creada"
              );
            }}
          >
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">Nueva suscripción</p>
                <h3>Cobro y plan</h3>
              </div>
            </div>

            <label className="admin-field">
              <span>Tenant</span>
              <select
                className="admin-select"
                value={subscriptionForm.tenantId}
                onChange={(event) => setSubscriptionForm((current) => ({ ...current, tenantId: event.target.value }))}
                required
              >
                <option value="">Selecciona un tenant</option>
                {data.tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="admin-field-grid">
              <label className="admin-field">
                <span>Plan</span>
                <input
                  className="admin-input"
                  value={subscriptionForm.plan}
                  onChange={(event) => setSubscriptionForm((current) => ({ ...current, plan: event.target.value }))}
                  placeholder="starter"
                  required
                />
              </label>

              <label className="admin-field">
                <span>Estado</span>
                <input
                  className="admin-input"
                  value={subscriptionForm.status}
                  onChange={(event) => setSubscriptionForm((current) => ({ ...current, status: event.target.value }))}
                  placeholder="active"
                />
              </label>
            </div>

            <div className="admin-field-grid">
              <label className="admin-field">
                <span>Inicio</span>
                <input
                  className="admin-input"
                  type="date"
                  value={subscriptionForm.startsAt}
                  onChange={(event) => setSubscriptionForm((current) => ({ ...current, startsAt: event.target.value }))}
                />
              </label>

              <label className="admin-field">
                <span>Fin</span>
                <input
                  className="admin-input"
                  type="date"
                  value={subscriptionForm.endsAt}
                  onChange={(event) => setSubscriptionForm((current) => ({ ...current, endsAt: event.target.value }))}
                />
              </label>
            </div>

            <button
              className="admin-button admin-button-primary"
              type="submit"
              disabled={saving === "create-subscription"}
            >
              {saving === "create-subscription" ? "Guardando..." : "Crear suscripción"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
