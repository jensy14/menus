"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import type { AdminPlatformResponse } from "../lib/api";
import {
  createAdminManualPayment,
  createAdminSubscriptionPlan,
  createAdminSubscription,
  createAdminTenant,
  createAdminVenue,
  updateAdminSubscriptionPlan,
  updateAdminSubscription,
  updateAdminTenant,
  updateAdminVenue,
  voidAdminManualPayment
} from "../lib/api";

type AdminPlatformPanelProps = {
  data: AdminPlatformResponse;
};

const pageSizes = [10, 25, 50, 100];
const paymentMethods = ["efectivo", "transferencia", "tarjeta", "otro"] as const;

function formatMoney(value: number, currency = "DOP") {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(value);
}

function todayInputDate() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value: string | null | undefined) {
  if (!value) {
    return "Sin fecha";
  }

  const date = new Date(value);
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

function getInitials(value: string) {
  return value
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

type TenantDraft = {
  name: string;
  slug: string;
};

type VenueDraft = {
  tenantId: string;
  parentId: string;
  kind: "restaurant" | "foodpark";
  name: string;
  city: string;
  baseColor: string;
};

type SubscriptionDraft = {
  tenantId: string;
  venueId: string;
  planId: string;
  plan: string;
  status: string;
  startsAt: string;
  endsAt: string;
};

type PlanDraft = {
  code: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  durationDays: string;
  active: boolean;
  sortOrder: string;
};

type PaymentDraft = {
  venueId: string;
  planId: string;
  amount: string;
  currency: string;
  durationDays: string;
  method: (typeof paymentMethods)[number];
  reference: string;
  notes: string;
  paidAt: string;
};

function createTenantDraft(tenant?: AdminPlatformResponse["tenants"][number]): TenantDraft {
  if (tenant) {
    return {
      name: tenant.name,
      slug: tenant.slug
    };
  }

  return {
    name: "",
    slug: ""
  };
}

function createVenueDraft(
  venue?: AdminPlatformResponse["venues"][number],
  tenantId?: string
): VenueDraft {
  if (venue) {
    return {
      tenantId: venue.tenantId,
      parentId: venue.parentId ?? "",
      kind: venue.kind,
      name: venue.name,
      city: venue.city ?? "",
      baseColor: venue.baseColor ?? "#C00310"
    };
  }

  return {
    tenantId: tenantId ?? "",
    parentId: "",
    kind: "restaurant",
    name: "",
    city: "Santo Domingo",
    baseColor: "#C00310"
  };
}

function createSubscriptionDraft(
  subscription?: AdminPlatformResponse["subscriptions"][number],
  tenantId?: string
): SubscriptionDraft {
  if (subscription) {
    return {
      tenantId: subscription.tenantId,
      venueId: subscription.venueId ?? "",
      planId: subscription.planId ?? "",
      plan: subscription.plan,
      status: subscription.status,
      startsAt: subscription.startsAt ? subscription.startsAt.slice(0, 10) : "",
      endsAt: subscription.endsAt ? subscription.endsAt.slice(0, 10) : ""
    };
  }

  return {
    tenantId: tenantId ?? "",
    venueId: "",
    planId: "",
    plan: "starter",
    status: "active",
    startsAt: "",
    endsAt: ""
  };
}

function createPlanDraft(plan?: AdminPlatformResponse["plans"][number]): PlanDraft {
  if (plan) {
    return {
      code: plan.code,
      name: plan.name,
      description: plan.description ?? "",
      price: String(plan.price),
      currency: plan.currency,
      durationDays: String(plan.durationDays),
      active: plan.active,
      sortOrder: String(plan.sortOrder)
    };
  }

  return {
    code: "",
    name: "",
    description: "",
    price: "0",
    currency: "DOP",
    durationDays: "30",
    active: true,
    sortOrder: "0"
  };
}

function createPaymentDraft(
  plan?: AdminPlatformResponse["plans"][number],
  venue?: AdminPlatformResponse["venues"][number]
): PaymentDraft {
  return {
    venueId: venue?.id ?? "",
    planId: plan?.id ?? "",
    amount: plan ? String(plan.price) : "",
    currency: plan?.currency ?? "DOP",
    durationDays: plan ? String(plan.durationDays) : "30",
    method: "transferencia",
    reference: "",
    notes: "",
    paidAt: todayInputDate()
  };
}

export function AdminPlatformPanel({ data }: AdminPlatformPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState("Gestiona tenants, venues y suscripciones.");
  const [saving, setSaving] = useState<string | null>(null);
  const [tenantSearch, setTenantSearch] = useState("");
  const [tenantPageSize, setTenantPageSize] = useState(10);
  const [tenantPage, setTenantPage] = useState(1);
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(data.tenants[0]?.id ?? null);
  const [tenantMode, setTenantMode] = useState<"list" | "create">("list");
  const [tenantEditing, setTenantEditing] = useState(false);
  const [tenantDraft, setTenantDraft] = useState<TenantDraft>(createTenantDraft(data.tenants[0]));

  const [venueSearch, setVenueSearch] = useState("");
  const [venuePageSize, setVenuePageSize] = useState(10);
  const [venuePage, setVenuePage] = useState(1);
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(data.venues[0]?.id ?? null);
  const [venueMode, setVenueMode] = useState<"list" | "create">("list");
  const [venueEditing, setVenueEditing] = useState(false);
  const [venueDraft, setVenueDraft] = useState<VenueDraft>(createVenueDraft(data.venues[0], data.tenants[0]?.id));

  const [subscriptionSearch, setSubscriptionSearch] = useState("");
  const [subscriptionPageSize, setSubscriptionPageSize] = useState(10);
  const [subscriptionPage, setSubscriptionPage] = useState(1);
  const [selectedSubscriptionId, setSelectedSubscriptionId] = useState<string | null>(data.subscriptions[0]?.id ?? null);
  const [subscriptionMode, setSubscriptionMode] = useState<"list" | "create">("list");
  const [subscriptionEditing, setSubscriptionEditing] = useState(false);
  const [subscriptionDraft, setSubscriptionDraft] = useState<SubscriptionDraft>(
    createSubscriptionDraft(data.subscriptions[0], data.tenants[0]?.id)
  );

  const [planSearch, setPlanSearch] = useState("");
  const [planPageSize, setPlanPageSize] = useState(10);
  const [planPage, setPlanPage] = useState(1);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(data.plans[0]?.id ?? null);
  const [planMode, setPlanMode] = useState<"list" | "create">("list");
  const [planEditing, setPlanEditing] = useState(false);
  const [planDraft, setPlanDraft] = useState<PlanDraft>(createPlanDraft(data.plans[0]));

  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentPageSize, setPaymentPageSize] = useState(10);
  const [paymentPage, setPaymentPage] = useState(1);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(data.payments[0]?.id ?? null);
  const [paymentMode, setPaymentMode] = useState<"list" | "create">("list");
  const [paymentDraft, setPaymentDraft] = useState<PaymentDraft>(createPaymentDraft(data.plans[0], data.venues[0]));
  const [voidReason, setVoidReason] = useState("");

  useEffect(() => {
    if (tenantMode === "create") {
      setTenantDraft(createTenantDraft());
      setTenantEditing(true);
      return;
    }

    const selected = data.tenants.find((tenant) => tenant.id === selectedTenantId) ?? data.tenants[0];
    if (selected) {
      setSelectedTenantId(selected.id);
      setTenantDraft(createTenantDraft(selected));
      setTenantEditing(false);
    }
  }, [data.tenants, selectedTenantId, tenantMode]);

  useEffect(() => {
    if (venueMode === "create") {
      setVenueDraft(createVenueDraft(undefined, data.tenants[0]?.id));
      setVenueEditing(true);
      return;
    }

    const selected = data.venues.find((venue) => venue.id === selectedVenueId) ?? data.venues[0];
    if (selected) {
      setSelectedVenueId(selected.id);
      setVenueDraft(createVenueDraft(selected, selected.tenantId));
      setVenueEditing(false);
    }
  }, [data.tenants, data.venues, selectedVenueId, venueMode]);

  useEffect(() => {
    if (subscriptionMode === "create") {
      setSubscriptionDraft(createSubscriptionDraft(undefined, data.tenants[0]?.id));
      setSubscriptionEditing(true);
      return;
    }

    const selected = data.subscriptions.find((subscription) => subscription.id === selectedSubscriptionId) ?? data.subscriptions[0];
    if (selected) {
      setSelectedSubscriptionId(selected.id);
      setSubscriptionDraft(createSubscriptionDraft(selected, selected.tenantId));
      setSubscriptionEditing(false);
    }
  }, [data.subscriptions, selectedSubscriptionId, subscriptionMode, data.tenants]);

  useEffect(() => {
    if (planMode === "create") {
      setPlanDraft(createPlanDraft());
      setPlanEditing(true);
      return;
    }

    const selected = data.plans.find((plan) => plan.id === selectedPlanId) ?? data.plans[0];
    if (selected) {
      setSelectedPlanId(selected.id);
      setPlanDraft(createPlanDraft(selected));
      setPlanEditing(false);
    }
  }, [data.plans, selectedPlanId, planMode]);

  const filteredTenants = useMemo(() => {
    const term = tenantSearch.trim().toLowerCase();
    return data.tenants.filter((tenant) => {
      return term.length === 0 || tenant.name.toLowerCase().includes(term) || tenant.slug.toLowerCase().includes(term);
    });
  }, [data.tenants, tenantSearch]);

  const filteredVenues = useMemo(() => {
    const term = venueSearch.trim().toLowerCase();
    return data.venues.filter((venue) => {
      return (
        term.length === 0 ||
        venue.name.toLowerCase().includes(term) ||
        venue.city?.toLowerCase().includes(term) ||
        venue.tenantName.toLowerCase().includes(term)
      );
    });
  }, [data.venues, venueSearch]);

  const filteredSubscriptions = useMemo(() => {
    const term = subscriptionSearch.trim().toLowerCase();
    return data.subscriptions.filter((subscription) => {
      return (
        term.length === 0 ||
        subscription.tenantName.toLowerCase().includes(term) ||
        subscription.venueName?.toLowerCase().includes(term) ||
        subscription.plan.toLowerCase().includes(term) ||
        subscription.status.toLowerCase().includes(term)
      );
    });
  }, [data.subscriptions, subscriptionSearch]);

  const filteredPlans = useMemo(() => {
    const term = planSearch.trim().toLowerCase();
    return data.plans.filter((plan) => {
      return (
        term.length === 0 ||
        plan.name.toLowerCase().includes(term) ||
        plan.code.toLowerCase().includes(term) ||
        plan.currency.toLowerCase().includes(term)
      );
    });
  }, [data.plans, planSearch]);

  const filteredPayments = useMemo(() => {
    const term = paymentSearch.trim().toLowerCase();
    return data.payments.filter((payment) => {
      return (
        term.length === 0 ||
        payment.venueName?.toLowerCase().includes(term) ||
        payment.tenantName?.toLowerCase().includes(term) ||
        payment.planName?.toLowerCase().includes(term) ||
        payment.reference?.toLowerCase().includes(term) ||
        payment.method.toLowerCase().includes(term) ||
        payment.status.toLowerCase().includes(term)
      );
    });
  }, [data.payments, paymentSearch]);

  const tenantTotalPages = Math.max(1, Math.ceil(filteredTenants.length / tenantPageSize));
  const venueTotalPages = Math.max(1, Math.ceil(filteredVenues.length / venuePageSize));
  const subscriptionTotalPages = Math.max(1, Math.ceil(filteredSubscriptions.length / subscriptionPageSize));
  const planTotalPages = Math.max(1, Math.ceil(filteredPlans.length / planPageSize));
  const paymentTotalPages = Math.max(1, Math.ceil(filteredPayments.length / paymentPageSize));
  const safeTenantPage = Math.min(tenantPage, tenantTotalPages);
  const safeVenuePage = Math.min(venuePage, venueTotalPages);
  const safeSubscriptionPage = Math.min(subscriptionPage, subscriptionTotalPages);
  const safePlanPage = Math.min(planPage, planTotalPages);
  const safePaymentPage = Math.min(paymentPage, paymentTotalPages);
  const pagedTenants = filteredTenants.slice((safeTenantPage - 1) * tenantPageSize, safeTenantPage * tenantPageSize);
  const pagedVenues = filteredVenues.slice((safeVenuePage - 1) * venuePageSize, safeVenuePage * venuePageSize);
  const pagedSubscriptions = filteredSubscriptions.slice(
    (safeSubscriptionPage - 1) * subscriptionPageSize,
    safeSubscriptionPage * subscriptionPageSize
  );
  const pagedPlans = filteredPlans.slice((safePlanPage - 1) * planPageSize, safePlanPage * planPageSize);
  const pagedPayments = filteredPayments.slice((safePaymentPage - 1) * paymentPageSize, safePaymentPage * paymentPageSize);
  const selectedTenant =
    tenantMode === "create" ? null : data.tenants.find((tenant) => tenant.id === selectedTenantId) ?? filteredTenants[0] ?? null;
  const selectedVenue =
    venueMode === "create" ? null : data.venues.find((venue) => venue.id === selectedVenueId) ?? filteredVenues[0] ?? null;
  const selectedSubscription =
    subscriptionMode === "create"
      ? null
      : data.subscriptions.find((subscription) => subscription.id === selectedSubscriptionId) ?? filteredSubscriptions[0] ?? null;
  const selectedPlan =
    planMode === "create" ? null : data.plans.find((plan) => plan.id === selectedPlanId) ?? filteredPlans[0] ?? null;
  const selectedPayment =
    paymentMode === "create"
      ? null
      : data.payments.find((payment) => payment.id === selectedPaymentId) ?? filteredPayments[0] ?? null;

  useEffect(() => {
    if (tenantPage > tenantTotalPages) {
      setTenantPage(tenantTotalPages);
    }
  }, [tenantPage, tenantTotalPages]);

  useEffect(() => {
    if (venuePage > venueTotalPages) {
      setVenuePage(venueTotalPages);
    }
  }, [venuePage, venueTotalPages]);

  useEffect(() => {
    if (subscriptionPage > subscriptionTotalPages) {
      setSubscriptionPage(subscriptionTotalPages);
    }
  }, [subscriptionPage, subscriptionTotalPages]);

  useEffect(() => {
    if (planPage > planTotalPages) {
      setPlanPage(planTotalPages);
    }
  }, [planPage, planTotalPages]);

  useEffect(() => {
    if (paymentPage > paymentTotalPages) {
      setPaymentPage(paymentTotalPages);
    }
  }, [paymentPage, paymentTotalPages]);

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

  async function saveTenant() {
    if (tenantMode === "create") {
      await runAction(
        "create-tenant",
        () => createAdminTenant({ name: tenantDraft.name, slug: tenantDraft.slug || undefined }),
        "Tenant creado"
      );
      return;
    }

    if (!selectedTenant) {
      return;
    }

    await runAction(
      `update-tenant-${selectedTenant.id}`,
      () => updateAdminTenant(selectedTenant.id, { name: tenantDraft.name, slug: tenantDraft.slug }),
      "Tenant actualizado"
    );
  }

  async function saveVenue() {
    if (venueMode === "create") {
      await runAction(
        "create-venue",
        () =>
          createAdminVenue({
            tenantId: venueDraft.tenantId,
            parentId: venueDraft.parentId || null,
            kind: venueDraft.kind,
            name: venueDraft.name,
            city: venueDraft.city || null,
            baseColor: venueDraft.baseColor || null
          }),
        "Venue creado"
      );
      return;
    }

    if (!selectedVenue) {
      return;
    }

    await runAction(
      `update-venue-${selectedVenue.id}`,
      () =>
        updateAdminVenue(selectedVenue.id, {
          tenantId: venueDraft.tenantId,
          parentId: venueDraft.parentId || null,
          kind: venueDraft.kind,
          name: venueDraft.name,
          city: venueDraft.city || null,
          baseColor: venueDraft.baseColor || null
        }),
      "Venue actualizado"
    );
  }

  async function saveSubscription() {
    if (subscriptionMode === "create") {
      await runAction(
        "create-subscription",
        () =>
          createAdminSubscription({
            tenantId: subscriptionDraft.tenantId,
            venueId: subscriptionDraft.venueId || null,
            planId: subscriptionDraft.planId || null,
            plan: subscriptionDraft.plan,
            status: subscriptionDraft.status,
            startsAt: subscriptionDraft.startsAt || null,
            endsAt: subscriptionDraft.endsAt || null
          }),
        "Suscripción creada"
      );
      return;
    }

    if (!selectedSubscription) {
      return;
    }

    await runAction(
      `update-subscription-${selectedSubscription.id}`,
      () =>
        updateAdminSubscription(selectedSubscription.id, {
          tenantId: subscriptionDraft.tenantId,
          venueId: subscriptionDraft.venueId || null,
          planId: subscriptionDraft.planId || null,
          plan: subscriptionDraft.plan,
          status: subscriptionDraft.status,
          startsAt: subscriptionDraft.startsAt || null,
          endsAt: subscriptionDraft.endsAt || null
        }),
      "Suscripción actualizada"
    );
  }

  async function savePlan() {
    const payload = {
      code: planDraft.code || undefined,
      name: planDraft.name,
      description: planDraft.description || null,
      price: Number(planDraft.price),
      currency: planDraft.currency || "DOP",
      durationDays: Number(planDraft.durationDays),
      active: planDraft.active,
      sortOrder: Number(planDraft.sortOrder)
    };

    if (planMode === "create") {
      await runAction("create-plan", () => createAdminSubscriptionPlan(payload), "Plan creado");
      return;
    }

    if (!selectedPlan) {
      return;
    }

    await runAction(`update-plan-${selectedPlan.id}`, () => updateAdminSubscriptionPlan(selectedPlan.id, payload), "Plan actualizado");
  }

  async function savePayment() {
    await runAction(
      "create-payment",
      () =>
        createAdminManualPayment({
          venueId: paymentDraft.venueId,
          planId: paymentDraft.planId,
          amount: Number(paymentDraft.amount),
          currency: paymentDraft.currency || "DOP",
          durationDays: Number(paymentDraft.durationDays),
          method: paymentDraft.method,
          reference: paymentDraft.reference || null,
          notes: paymentDraft.notes || null,
          paidAt: paymentDraft.paidAt || null
        }),
      "Pago confirmado y suscripción actualizada"
    );
  }

  async function voidPayment(paymentId: string) {
    await runAction(
      `void-payment-${paymentId}`,
      () => voidAdminManualPayment(paymentId, { reason: voidReason || "Anulado desde super panel" }),
      "Pago anulado"
    );
  }

  return (
    <div className="admin-content">
      <section className="admin-section">
        <div className="admin-section-head admin-section-head-compact">
          <div>
            <p className="admin-section-kicker">SaaS</p>
            <h2>Plataforma y gobierno</h2>
            <p className="admin-paragraph">Panel super administrativo con navegación por fila, filtros y detalle editable.</p>
          </div>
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
          <article className="admin-summary-card">
            <span>Planes activos</span>
            <strong>{data.metrics.activePlansCount}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Cobros confirmados</span>
            <strong>{formatMoney(data.metrics.confirmedPaymentsTotal)}</strong>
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
                value={tenantSearch}
                onChange={(event) => {
                  setTenantSearch(event.target.value);
                  setTenantPage(1);
                }}
                placeholder="Buscar tenant"
              />
            </label>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tenant</th>
                  <th>Slug</th>
                  <th>Venues</th>
                  <th>Subscripciones</th>
                  <th>Registro</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pagedTenants.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="admin-empty-inline">
                      No hay tenants con esos filtros.
                    </td>
                  </tr>
                ) : (
                  pagedTenants.map((tenant) => (
                    <tr
                      key={tenant.id}
                      className={tenant.id === selectedTenant?.id ? "is-selected" : ""}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setTenantMode("list");
                        setSelectedTenantId(tenant.id);
                        setTenantDraft(createTenantDraft(tenant));
                        setTenantEditing(false);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setTenantMode("list");
                          setSelectedTenantId(tenant.id);
                          setTenantDraft(createTenantDraft(tenant));
                          setTenantEditing(false);
                        }
                      }}
                    >
                      <td>
                        <strong>{tenant.name}</strong>
                      </td>
                      <td>{tenant.slug}</td>
                      <td>{tenant.venuesCount}</td>
                      <td>{tenant.subscriptionsCount}</td>
                      <td>{formatDateTime(tenant.createdAt)}</td>
                      <td className="admin-row-arrow">›</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="admin-table-footer">
            <p>
              Mostrando {filteredTenants.length === 0 ? 0 : (safeTenantPage - 1) * tenantPageSize + 1} a{" "}
              {Math.min(safeTenantPage * tenantPageSize, filteredTenants.length)} de {filteredTenants.length} registros
            </p>
            <div className="admin-pagination">
              <label className="admin-pagination-size">
                <span>Mostrar:</span>
                <select
                  className="admin-select"
                  value={tenantPageSize}
                  onChange={(event) => {
                    setTenantPageSize(Number(event.target.value));
                    setTenantPage(1);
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
                  onClick={() => setTenantPage((current) => Math.max(1, current - 1))}
                  disabled={safeTenantPage <= 1}
                >
                  ‹
                </button>
                <span className="admin-pagination-current">
                  {safeTenantPage} / {tenantTotalPages}
                </span>
                <button
                  className="admin-button admin-button-secondary admin-button-small"
                  type="button"
                  onClick={() => setTenantPage((current) => Math.min(tenantTotalPages, current + 1))}
                  disabled={safeTenantPage >= tenantTotalPages}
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
              <p className="admin-section-kicker">{tenantMode === "create" ? "Nuevo tenant" : "Detalle"}</p>
              <h3>{tenantMode === "create" ? "Crear tenant" : selectedTenant?.name ?? "Selecciona un tenant"}</h3>
              <p className="admin-paragraph">Aquí viven las acciones del tenant, no dentro de la tabla.</p>
            </div>
            <button
              className="admin-fab admin-fab-inline"
              type="button"
              onClick={() => {
                setTenantMode("create");
                setTenantDraft(createTenantDraft());
                setSelectedTenantId(null);
                setTenantEditing(true);
              }}
            >
              <span>+</span>
              Nuevo tenant
            </button>
          </div>

          {selectedTenant || tenantMode === "create" ? (
            <>
              <div className="admin-detail-hero">
                <div className="admin-avatar admin-avatar-large">{getInitials(tenantDraft.name || selectedTenant?.name || "T")}</div>
                <div>
                  <strong>{tenantDraft.name || selectedTenant?.name || "Nuevo tenant"}</strong>
                  <p>{tenantDraft.slug || selectedTenant?.slug || "Sin slug"}</p>
                  <p>{selectedTenant ? `Creado ${formatDateTime(selectedTenant.createdAt)}` : "Borrador nuevo"}</p>
                </div>
                <div className="admin-detail-actions">
                  {!tenantEditing ? (
                    <button className="admin-button admin-button-secondary" type="button" onClick={() => setTenantEditing(true)}>
                      Editar
                    </button>
                  ) : (
                    <>
                      <button
                        className="admin-button admin-button-secondary"
                        type="button"
                        onClick={() => {
                          if (tenantMode === "create") {
                            setTenantDraft(createTenantDraft());
                          } else if (selectedTenant) {
                            setTenantDraft(createTenantDraft(selectedTenant));
                            setTenantEditing(false);
                          }
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        className="admin-button admin-button-primary"
                        type="button"
                        onClick={() => void saveTenant()}
                        disabled={saving === "create-tenant" || saving?.startsWith("update-tenant-")}
                      >
                        {isPending || saving === "create-tenant" || saving?.startsWith("update-tenant-")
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
                      <h4>Datos del tenant</h4>
                    </div>
                  </div>

                  <label className="admin-field">
                    <span>Nombre</span>
                    <input
                      className="admin-input"
                      value={tenantDraft.name}
                      onChange={(event) => setTenantDraft((current) => ({ ...current, name: event.target.value }))}
                      disabled={!tenantEditing}
                    />
                  </label>

                  <label className="admin-field">
                    <span>Slug</span>
                    <input
                      className="admin-input"
                      value={tenantDraft.slug}
                      onChange={(event) => setTenantDraft((current) => ({ ...current, slug: event.target.value }))}
                      disabled={!tenantEditing}
                    />
                  </label>
                </section>

                <section className="admin-detail-section">
                  <div className="admin-card-head">
                    <div>
                      <p className="admin-section-kicker">Resumen</p>
                      <h4>Relaciones</h4>
                    </div>
                  </div>

                  <dl className="admin-detail-summary">
                    <div>
                      <dt>Venues</dt>
                      <dd>{selectedTenant?.venuesCount ?? 0}</dd>
                    </div>
                    <div>
                      <dt>Suscripciones</dt>
                      <dd>{selectedTenant?.subscriptionsCount ?? 0}</dd>
                    </div>
                    <div>
                      <dt>Creado</dt>
                      <dd>{selectedTenant ? formatDateTime(selectedTenant.createdAt) : "Pendiente"}</dd>
                    </div>
                    <div>
                      <dt>Actualizado</dt>
                      <dd>{selectedTenant ? formatDateTime(selectedTenant.updatedAt) : "Pendiente"}</dd>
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
                    <strong>Creado</strong>
                    <p>{selectedTenant ? formatDateTime(selectedTenant.createdAt) : "Pendiente"}</p>
                  </article>
                  <article>
                    <strong>Actualizado</strong>
                    <p>{selectedTenant ? formatDateTime(selectedTenant.updatedAt) : "Pendiente"}</p>
                  </article>
                </div>
              </section>
            </>
          ) : (
            <div className="admin-empty-inline">Selecciona un tenant o crea uno nuevo.</div>
          )}
        </article>
      </section>

      <section className="admin-dual-grid">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Venues</p>
              <h3>Restaurantes y food parks</h3>
            </div>
            <button
              className="admin-button admin-button-secondary"
              type="button"
              onClick={() => {
                setVenueMode("create");
                setVenueDraft(createVenueDraft(undefined, data.tenants[0]?.id));
                setSelectedVenueId(null);
                setVenueEditing(true);
              }}
            >
              + Venue
            </button>
          </div>

          <div className="admin-crud-toolbar">
            <label className="admin-crud-search">
              <span>Buscar</span>
              <input
                className="admin-input"
                value={venueSearch}
                onChange={(event) => {
                  setVenueSearch(event.target.value);
                  setVenuePage(1);
                }}
                placeholder="Buscar venue"
              />
            </label>
          </div>

          <ul className="admin-list">
            {pagedVenues.length === 0 ? (
              <li className="admin-empty-inline">No hay venues con esos filtros.</li>
            ) : (
              pagedVenues.map((venue) => (
                <li
                  key={venue.id}
                  className={`admin-list-item ${venue.id === selectedVenue?.id ? "is-selected" : ""}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setVenueMode("list");
                    setSelectedVenueId(venue.id);
                    setVenueDraft(createVenueDraft(venue, venue.tenantId));
                    setVenueEditing(false);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setVenueMode("list");
                      setSelectedVenueId(venue.id);
                      setVenueDraft(createVenueDraft(venue, venue.tenantId));
                      setVenueEditing(false);
                    }
                  }}
                >
                  <div>
                    <strong>{venue.name}</strong>
                    <p>{venue.kind} · {venue.city ?? "Sin ciudad"} · {venue.tenantName}</p>
                  </div>
                  <span className="admin-row-arrow">›</span>
                </li>
              ))
            )}
          </ul>

          <div className="admin-table-footer">
            <p>
              Mostrando {filteredVenues.length === 0 ? 0 : (safeVenuePage - 1) * venuePageSize + 1} a{" "}
              {Math.min(safeVenuePage * venuePageSize, filteredVenues.length)} de {filteredVenues.length} registros
            </p>
            <div className="admin-pagination">
              <label className="admin-pagination-size">
                <span>Mostrar:</span>
                <select
                  className="admin-select"
                  value={venuePageSize}
                  onChange={(event) => {
                    setVenuePageSize(Number(event.target.value));
                    setVenuePage(1);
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
                  onClick={() => setVenuePage((current) => Math.max(1, current - 1))}
                  disabled={safeVenuePage <= 1}
                >
                  ‹
                </button>
                <span className="admin-pagination-current">
                  {safeVenuePage} / {venueTotalPages}
                </span>
                <button
                  className="admin-button admin-button-secondary admin-button-small"
                  type="button"
                  onClick={() => setVenuePage((current) => Math.min(venueTotalPages, current + 1))}
                  disabled={safeVenuePage >= venueTotalPages}
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </article>

        <article className="admin-card admin-form">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">{venueMode === "create" ? "Nuevo venue" : "Detalle"}</p>
              <h3>{venueMode === "create" ? "Crear venue" : selectedVenue?.name ?? "Selecciona un venue"}</h3>
            </div>
          </div>

          {selectedVenue || venueMode === "create" ? (
            <>
              <label className="admin-field">
                <span>Tenant</span>
                <select
                  className="admin-select"
                  value={venueDraft.tenantId}
                  onChange={(event) => setVenueDraft((current) => ({ ...current, tenantId: event.target.value }))}
                  disabled={!venueEditing}
                >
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
                    value={venueDraft.kind}
                    onChange={(event) =>
                      setVenueDraft((current) => ({
                        ...current,
                        kind: event.target.value as "restaurant" | "foodpark"
                      }))
                    }
                    disabled={!venueEditing}
                  >
                    <option value="restaurant">Restaurante</option>
                    <option value="foodpark">Food park</option>
                  </select>
                </label>

                <label className="admin-field">
                  <span>Ciudad</span>
                  <input
                    className="admin-input"
                    value={venueDraft.city}
                    onChange={(event) => setVenueDraft((current) => ({ ...current, city: event.target.value }))}
                    disabled={!venueEditing}
                  />
                </label>
              </div>

              <label className="admin-field">
                <span>Padre</span>
                <select
                  className="admin-select"
                  value={venueDraft.parentId}
                  onChange={(event) => setVenueDraft((current) => ({ ...current, parentId: event.target.value }))}
                  disabled={!venueEditing}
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
                  value={venueDraft.name}
                  onChange={(event) => setVenueDraft((current) => ({ ...current, name: event.target.value }))}
                  disabled={!venueEditing}
                />
              </label>

              <div className="admin-field-grid">
                <label className="admin-field">
                  <span>Color base</span>
                  <input
                    className="admin-input admin-input-color"
                    type="color"
                    value={/^#[0-9A-F]{6}$/i.test(venueDraft.baseColor) ? venueDraft.baseColor : "#C00310"}
                    onChange={(event) => setVenueDraft((current) => ({ ...current, baseColor: event.target.value.toUpperCase() }))}
                    disabled={!venueEditing}
                  />
                </label>

                <label className="admin-field">
                  <span>Hex</span>
                  <input
                    className="admin-input"
                    value={venueDraft.baseColor}
                    onChange={(event) => setVenueDraft((current) => ({ ...current, baseColor: event.target.value.toUpperCase() }))}
                    disabled={!venueEditing}
                    placeholder="#C00310"
                  />
                </label>
              </div>

              <div className="admin-detail-actions">
                {!venueEditing ? (
                  <button className="admin-button admin-button-secondary" type="button" onClick={() => setVenueEditing(true)}>
                    Editar
                  </button>
                ) : (
                  <>
                    <button
                      className="admin-button admin-button-secondary"
                      type="button"
                      onClick={() => {
                        if (venueMode === "create") {
                          setVenueDraft(createVenueDraft(undefined, data.tenants[0]?.id));
                        } else if (selectedVenue) {
                          setVenueDraft(createVenueDraft(selectedVenue, selectedVenue.tenantId));
                          setVenueEditing(false);
                        }
                      }}
                    >
                      Cancelar
                    </button>
                    <button
                      className="admin-button admin-button-primary"
                      type="button"
                      onClick={() => void saveVenue()}
                      disabled={saving === "create-venue" || saving?.startsWith("update-venue-")}
                    >
                      {isPending || saving === "create-venue" || saving?.startsWith("update-venue-")
                        ? "Guardando..."
                        : "Guardar cambios"}
                    </button>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="admin-empty-inline">Selecciona un venue o crea uno nuevo.</div>
          )}
        </article>
      </section>

      <section className="admin-dual-grid">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Suscripciones</p>
              <h3>Planes activos</h3>
            </div>
            <button
              className="admin-button admin-button-secondary"
              type="button"
              onClick={() => {
                setSubscriptionMode("create");
                setSubscriptionDraft(createSubscriptionDraft(undefined, data.tenants[0]?.id));
                setSelectedSubscriptionId(null);
                setSubscriptionEditing(true);
              }}
            >
              + Suscripción
            </button>
          </div>

          <div className="admin-crud-toolbar">
            <label className="admin-crud-search">
              <span>Buscar</span>
              <input
                className="admin-input"
                value={subscriptionSearch}
                onChange={(event) => {
                  setSubscriptionSearch(event.target.value);
                  setSubscriptionPage(1);
                }}
                placeholder="Buscar suscripción"
              />
            </label>
          </div>

          <ul className="admin-list">
            {pagedSubscriptions.length === 0 ? (
              <li className="admin-empty-inline">No hay suscripciones con esos filtros.</li>
            ) : (
              pagedSubscriptions.map((subscription) => (
                <li
                  key={subscription.id}
                  className={`admin-list-item ${subscription.id === selectedSubscription?.id ? "is-selected" : ""}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSubscriptionMode("list");
                    setSelectedSubscriptionId(subscription.id);
                    setSubscriptionDraft(createSubscriptionDraft(subscription, subscription.tenantId));
                    setSubscriptionEditing(false);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSubscriptionMode("list");
                      setSelectedSubscriptionId(subscription.id);
                      setSubscriptionDraft(createSubscriptionDraft(subscription, subscription.tenantId));
                      setSubscriptionEditing(false);
                    }
                  }}
                >
                  <div>
                    <strong>{subscription.plan}</strong>
                    <p>{subscription.venueName ?? subscription.tenantName} · {subscription.status}</p>
                  </div>
                  <span className="admin-row-arrow">›</span>
                </li>
              ))
            )}
          </ul>

          <div className="admin-table-footer">
            <p>
              Mostrando {filteredSubscriptions.length === 0 ? 0 : (safeSubscriptionPage - 1) * subscriptionPageSize + 1} a{" "}
              {Math.min(safeSubscriptionPage * subscriptionPageSize, filteredSubscriptions.length)} de {filteredSubscriptions.length} registros
            </p>
            <div className="admin-pagination">
              <label className="admin-pagination-size">
                <span>Mostrar:</span>
                <select
                  className="admin-select"
                  value={subscriptionPageSize}
                  onChange={(event) => {
                    setSubscriptionPageSize(Number(event.target.value));
                    setSubscriptionPage(1);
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
                  onClick={() => setSubscriptionPage((current) => Math.max(1, current - 1))}
                  disabled={safeSubscriptionPage <= 1}
                >
                  ‹
                </button>
                <span className="admin-pagination-current">
                  {safeSubscriptionPage} / {subscriptionTotalPages}
                </span>
                <button
                  className="admin-button admin-button-secondary admin-button-small"
                  type="button"
                  onClick={() => setSubscriptionPage((current) => Math.min(subscriptionTotalPages, current + 1))}
                  disabled={safeSubscriptionPage >= subscriptionTotalPages}
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </article>

        <article className="admin-card admin-form">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">{subscriptionMode === "create" ? "Nueva suscripción" : "Detalle"}</p>
              <h3>{subscriptionMode === "create" ? "Crear suscripción" : selectedSubscription?.plan ?? "Selecciona una suscripción"}</h3>
            </div>
          </div>

          {selectedSubscription || subscriptionMode === "create" ? (
            <>
              <label className="admin-field">
                <span>Tenant</span>
                <select
                  className="admin-select"
                  value={subscriptionDraft.tenantId}
                  onChange={(event) => setSubscriptionDraft((current) => ({ ...current, tenantId: event.target.value }))}
                  disabled={!subscriptionEditing}
                >
                  {data.tenants.map((tenant) => (
                    <option key={tenant.id} value={tenant.id}>
                      {tenant.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Restaurante / venue</span>
                <select
                  className="admin-select"
                  value={subscriptionDraft.venueId}
                  onChange={(event) => {
                    const venue = data.venues.find((entry) => entry.id === event.target.value);
                    setSubscriptionDraft((current) => ({
                      ...current,
                      venueId: event.target.value,
                      tenantId: venue?.tenantId ?? current.tenantId
                    }));
                  }}
                  disabled={!subscriptionEditing}
                >
                  <option value="">Sin restaurante específico</option>
                  {data.venues.map((venue) => (
                    <option key={venue.id} value={venue.id}>
                      {venue.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="admin-field-grid">
                <label className="admin-field">
                  <span>Plan</span>
                  <select
                    className="admin-select"
                    value={subscriptionDraft.planId}
                    onChange={(event) => {
                      const plan = data.plans.find((entry) => entry.id === event.target.value);
                      setSubscriptionDraft((current) => ({
                        ...current,
                        planId: event.target.value,
                        plan: plan?.code ?? current.plan
                      }));
                    }}
                    disabled={!subscriptionEditing}
                  >
                    <option value="">Plan manual</option>
                    {data.plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="admin-field">
                  <span>Estado</span>
                  <input
                    className="admin-input"
                    value={subscriptionDraft.status}
                    onChange={(event) => setSubscriptionDraft((current) => ({ ...current, status: event.target.value }))}
                    disabled={!subscriptionEditing}
                  />
                </label>
              </div>

              <div className="admin-field-grid">
                <label className="admin-field">
                  <span>Inicio</span>
                  <input
                    className="admin-input"
                    type="date"
                    value={subscriptionDraft.startsAt}
                    onChange={(event) => setSubscriptionDraft((current) => ({ ...current, startsAt: event.target.value }))}
                    disabled={!subscriptionEditing}
                  />
                </label>

                <label className="admin-field">
                  <span>Fin</span>
                  <input
                    className="admin-input"
                    type="date"
                    value={subscriptionDraft.endsAt}
                    onChange={(event) => setSubscriptionDraft((current) => ({ ...current, endsAt: event.target.value }))}
                    disabled={!subscriptionEditing}
                  />
                </label>
              </div>

              <div className="admin-detail-actions">
                {!subscriptionEditing ? (
                  <button
                    className="admin-button admin-button-secondary"
                    type="button"
                    onClick={() => setSubscriptionEditing(true)}
                  >
                    Editar
                  </button>
                ) : (
                  <>
                    <button
                      className="admin-button admin-button-secondary"
                      type="button"
                      onClick={() => {
                        if (subscriptionMode === "create") {
                          setSubscriptionDraft(createSubscriptionDraft(undefined, data.tenants[0]?.id));
                        } else if (selectedSubscription) {
                          setSubscriptionDraft(createSubscriptionDraft(selectedSubscription, selectedSubscription.tenantId));
                          setSubscriptionEditing(false);
                        }
                      }}
                    >
                      Cancelar
                    </button>
                    <button
                      className="admin-button admin-button-primary"
                      type="button"
                      onClick={() => void saveSubscription()}
                      disabled={saving === "create-subscription" || saving?.startsWith("update-subscription-")}
                    >
                      {isPending || saving === "create-subscription" || saving?.startsWith("update-subscription-")
                        ? "Guardando..."
                        : "Guardar cambios"}
                    </button>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="admin-empty-inline">Selecciona una suscripción o crea una nueva.</div>
          )}
        </article>
      </section>

      <section className="admin-dual-grid">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Planes</p>
              <h3>Planes de suscripción</h3>
            </div>
            <button
              className="admin-button admin-button-secondary"
              type="button"
              onClick={() => {
                setPlanMode("create");
                setPlanDraft(createPlanDraft());
                setSelectedPlanId(null);
                setPlanEditing(true);
              }}
            >
              + Plan
            </button>
          </div>

          <div className="admin-crud-toolbar">
            <label className="admin-crud-search">
              <span>Buscar</span>
              <input
                className="admin-input"
                value={planSearch}
                onChange={(event) => {
                  setPlanSearch(event.target.value);
                  setPlanPage(1);
                }}
                placeholder="Buscar plan"
              />
            </label>
          </div>

          <ul className="admin-list">
            {pagedPlans.length === 0 ? (
              <li className="admin-empty-inline">No hay planes con esos filtros.</li>
            ) : (
              pagedPlans.map((plan) => (
                <li
                  key={plan.id}
                  className={`admin-list-item ${plan.id === selectedPlan?.id ? "is-selected" : ""}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setPlanMode("list");
                    setSelectedPlanId(plan.id);
                    setPlanDraft(createPlanDraft(plan));
                    setPlanEditing(false);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setPlanMode("list");
                      setSelectedPlanId(plan.id);
                      setPlanDraft(createPlanDraft(plan));
                      setPlanEditing(false);
                    }
                  }}
                >
                  <div>
                    <strong>{plan.name}</strong>
                    <p>
                      {plan.code} · {formatMoney(plan.price, plan.currency)} · {plan.durationDays} días ·{" "}
                      {plan.active ? "activo" : "inactivo"}
                    </p>
                  </div>
                  <span className="admin-row-arrow">›</span>
                </li>
              ))
            )}
          </ul>

          <div className="admin-table-footer">
            <p>
              Mostrando {filteredPlans.length === 0 ? 0 : (safePlanPage - 1) * planPageSize + 1} a{" "}
              {Math.min(safePlanPage * planPageSize, filteredPlans.length)} de {filteredPlans.length} registros
            </p>
            <div className="admin-pagination">
              <label className="admin-pagination-size">
                <span>Mostrar:</span>
                <select
                  className="admin-select"
                  value={planPageSize}
                  onChange={(event) => {
                    setPlanPageSize(Number(event.target.value));
                    setPlanPage(1);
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
                  onClick={() => setPlanPage((current) => Math.max(1, current - 1))}
                  disabled={safePlanPage <= 1}
                >
                  ‹
                </button>
                <span className="admin-pagination-current">
                  {safePlanPage} / {planTotalPages}
                </span>
                <button
                  className="admin-button admin-button-secondary admin-button-small"
                  type="button"
                  onClick={() => setPlanPage((current) => Math.min(planTotalPages, current + 1))}
                  disabled={safePlanPage >= planTotalPages}
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </article>

        <article className="admin-card admin-form">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">{planMode === "create" ? "Nuevo plan" : "Detalle"}</p>
              <h3>{planMode === "create" ? "Crear plan" : selectedPlan?.name ?? "Selecciona un plan"}</h3>
            </div>
          </div>

          {selectedPlan || planMode === "create" ? (
            <>
              <div className="admin-field-grid">
                <label className="admin-field">
                  <span>Nombre</span>
                  <input
                    className="admin-input"
                    value={planDraft.name}
                    onChange={(event) => setPlanDraft((current) => ({ ...current, name: event.target.value }))}
                    disabled={!planEditing}
                  />
                </label>

                <label className="admin-field">
                  <span>Código</span>
                  <input
                    className="admin-input"
                    value={planDraft.code}
                    onChange={(event) => setPlanDraft((current) => ({ ...current, code: event.target.value }))}
                    disabled={!planEditing}
                  />
                </label>
              </div>

              <label className="admin-field">
                <span>Descripción</span>
                <textarea
                  className="admin-textarea"
                  value={planDraft.description}
                  onChange={(event) => setPlanDraft((current) => ({ ...current, description: event.target.value }))}
                  disabled={!planEditing}
                  rows={3}
                />
              </label>

              <div className="admin-field-grid">
                <label className="admin-field">
                  <span>Precio</span>
                  <input
                    className="admin-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={planDraft.price}
                    onChange={(event) => setPlanDraft((current) => ({ ...current, price: event.target.value }))}
                    disabled={!planEditing}
                  />
                </label>

                <label className="admin-field">
                  <span>Moneda</span>
                  <input
                    className="admin-input"
                    value={planDraft.currency}
                    onChange={(event) => setPlanDraft((current) => ({ ...current, currency: event.target.value.toUpperCase() }))}
                    disabled={!planEditing}
                    maxLength={3}
                  />
                </label>
              </div>

              <div className="admin-field-grid">
                <label className="admin-field">
                  <span>Duración días</span>
                  <input
                    className="admin-input"
                    type="number"
                    min="1"
                    value={planDraft.durationDays}
                    onChange={(event) => setPlanDraft((current) => ({ ...current, durationDays: event.target.value }))}
                    disabled={!planEditing}
                  />
                </label>

                <label className="admin-field">
                  <span>Orden</span>
                  <input
                    className="admin-input"
                    type="number"
                    min="0"
                    value={planDraft.sortOrder}
                    onChange={(event) => setPlanDraft((current) => ({ ...current, sortOrder: event.target.value }))}
                    disabled={!planEditing}
                  />
                </label>
              </div>

              <label className="admin-toggle-row">
                <input
                  type="checkbox"
                  checked={planDraft.active}
                  onChange={(event) => setPlanDraft((current) => ({ ...current, active: event.target.checked }))}
                  disabled={!planEditing}
                />
                <span>Plan activo</span>
              </label>

              <div className="admin-detail-actions">
                {!planEditing ? (
                  <button className="admin-button admin-button-secondary" type="button" onClick={() => setPlanEditing(true)}>
                    Editar
                  </button>
                ) : (
                  <>
                    <button
                      className="admin-button admin-button-secondary"
                      type="button"
                      onClick={() => {
                        if (planMode === "create") {
                          setPlanDraft(createPlanDraft());
                        } else if (selectedPlan) {
                          setPlanDraft(createPlanDraft(selectedPlan));
                          setPlanEditing(false);
                        }
                      }}
                    >
                      Cancelar
                    </button>
                    <button
                      className="admin-button admin-button-primary"
                      type="button"
                      onClick={() => void savePlan()}
                      disabled={saving === "create-plan" || saving?.startsWith("update-plan-")}
                    >
                      {isPending || saving === "create-plan" || saving?.startsWith("update-plan-")
                        ? "Guardando..."
                        : "Guardar cambios"}
                    </button>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="admin-empty-inline">Selecciona un plan o crea uno nuevo.</div>
          )}
        </article>
      </section>

      <section className="admin-dual-grid">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Pagos</p>
              <h3>Pagos manuales</h3>
            </div>
            <button
              className="admin-button admin-button-primary"
              type="button"
              onClick={() => {
                setPaymentMode("create");
                setPaymentDraft(createPaymentDraft(data.plans.find((plan) => plan.active) ?? data.plans[0], data.venues[0]));
                setSelectedPaymentId(null);
                setVoidReason("");
              }}
            >
              + Confirmar pago
            </button>
          </div>

          <div className="admin-crud-toolbar">
            <label className="admin-crud-search">
              <span>Buscar</span>
              <input
                className="admin-input"
                value={paymentSearch}
                onChange={(event) => {
                  setPaymentSearch(event.target.value);
                  setPaymentPage(1);
                }}
                placeholder="Buscar pago"
              />
            </label>
          </div>

          <ul className="admin-list">
            {pagedPayments.length === 0 ? (
              <li className="admin-empty-inline">No hay pagos con esos filtros.</li>
            ) : (
              pagedPayments.map((payment) => (
                <li
                  key={payment.id}
                  className={`admin-list-item ${payment.id === selectedPayment?.id ? "is-selected" : ""}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setPaymentMode("list");
                    setSelectedPaymentId(payment.id);
                    setVoidReason("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setPaymentMode("list");
                      setSelectedPaymentId(payment.id);
                      setVoidReason("");
                    }
                  }}
                >
                  <div>
                    <strong>{formatMoney(payment.amount, payment.currency)}</strong>
                    <p>
                      {payment.venueName ?? "Sin venue"} · {payment.planName ?? payment.planCode ?? "Plan"} · {payment.status}
                    </p>
                  </div>
                  <span className="admin-row-arrow">›</span>
                </li>
              ))
            )}
          </ul>

          <div className="admin-table-footer">
            <p>
              Mostrando {filteredPayments.length === 0 ? 0 : (safePaymentPage - 1) * paymentPageSize + 1} a{" "}
              {Math.min(safePaymentPage * paymentPageSize, filteredPayments.length)} de {filteredPayments.length} registros
            </p>
            <div className="admin-pagination">
              <label className="admin-pagination-size">
                <span>Mostrar:</span>
                <select
                  className="admin-select"
                  value={paymentPageSize}
                  onChange={(event) => {
                    setPaymentPageSize(Number(event.target.value));
                    setPaymentPage(1);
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
                  onClick={() => setPaymentPage((current) => Math.max(1, current - 1))}
                  disabled={safePaymentPage <= 1}
                >
                  ‹
                </button>
                <span className="admin-pagination-current">
                  {safePaymentPage} / {paymentTotalPages}
                </span>
                <button
                  className="admin-button admin-button-secondary admin-button-small"
                  type="button"
                  onClick={() => setPaymentPage((current) => Math.min(paymentTotalPages, current + 1))}
                  disabled={safePaymentPage >= paymentTotalPages}
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </article>

        <article className="admin-card admin-form">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">{paymentMode === "create" ? "Nuevo pago" : "Detalle"}</p>
              <h3>{paymentMode === "create" ? "Confirmar pago manual" : selectedPayment?.venueName ?? "Selecciona un pago"}</h3>
            </div>
          </div>

          {paymentMode === "create" ? (
            <>
              <label className="admin-field">
                <span>Restaurante / venue</span>
                <select
                  className="admin-select"
                  value={paymentDraft.venueId}
                  onChange={(event) => setPaymentDraft((current) => ({ ...current, venueId: event.target.value }))}
                >
                  {data.venues.map((venue) => (
                    <option key={venue.id} value={venue.id}>
                      {venue.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Plan</span>
                <select
                  className="admin-select"
                  value={paymentDraft.planId}
                  onChange={(event) => {
                    const plan = data.plans.find((entry) => entry.id === event.target.value);
                    setPaymentDraft((current) => ({
                      ...current,
                      planId: event.target.value,
                      amount: plan ? String(plan.price) : current.amount,
                      currency: plan?.currency ?? current.currency,
                      durationDays: plan ? String(plan.durationDays) : current.durationDays
                    }));
                  }}
                >
                  {data.plans
                    .filter((plan) => plan.active)
                    .map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name}
                      </option>
                    ))}
                </select>
              </label>

              <div className="admin-field-grid">
                <label className="admin-field">
                  <span>Monto</span>
                  <input
                    className="admin-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={paymentDraft.amount}
                    onChange={(event) => setPaymentDraft((current) => ({ ...current, amount: event.target.value }))}
                  />
                </label>

                <label className="admin-field">
                  <span>Moneda</span>
                  <input
                    className="admin-input"
                    value={paymentDraft.currency}
                    maxLength={3}
                    onChange={(event) => setPaymentDraft((current) => ({ ...current, currency: event.target.value.toUpperCase() }))}
                  />
                </label>
              </div>

              <div className="admin-field-grid">
                <label className="admin-field">
                  <span>Duración días</span>
                  <input
                    className="admin-input"
                    type="number"
                    min="1"
                    value={paymentDraft.durationDays}
                    onChange={(event) => setPaymentDraft((current) => ({ ...current, durationDays: event.target.value }))}
                  />
                </label>

                <label className="admin-field">
                  <span>Fecha de pago</span>
                  <input
                    className="admin-input"
                    type="date"
                    value={paymentDraft.paidAt}
                    onChange={(event) => setPaymentDraft((current) => ({ ...current, paidAt: event.target.value }))}
                  />
                </label>
              </div>

              <div className="admin-field-grid">
                <label className="admin-field">
                  <span>Método</span>
                  <select
                    className="admin-select"
                    value={paymentDraft.method}
                    onChange={(event) =>
                      setPaymentDraft((current) => ({
                        ...current,
                        method: event.target.value as PaymentDraft["method"]
                      }))
                    }
                  >
                    {paymentMethods.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="admin-field">
                  <span>Referencia</span>
                  <input
                    className="admin-input"
                    value={paymentDraft.reference}
                    onChange={(event) => setPaymentDraft((current) => ({ ...current, reference: event.target.value }))}
                    placeholder="Transferencia, recibo o comprobante"
                  />
                </label>
              </div>

              <label className="admin-field">
                <span>Notas</span>
                <textarea
                  className="admin-textarea"
                  value={paymentDraft.notes}
                  onChange={(event) => setPaymentDraft((current) => ({ ...current, notes: event.target.value }))}
                  rows={3}
                />
              </label>

              <div className="admin-detail-actions">
                <button
                  className="admin-button admin-button-secondary"
                  type="button"
                  onClick={() => {
                    setPaymentMode("list");
                    setPaymentDraft(createPaymentDraft(data.plans[0], data.venues[0]));
                  }}
                >
                  Cancelar
                </button>
                <button
                  className="admin-button admin-button-primary"
                  type="button"
                  onClick={() => void savePayment()}
                  disabled={saving === "create-payment" || data.plans.length === 0 || data.venues.length === 0}
                >
                  {isPending || saving === "create-payment" ? "Confirmando..." : "Confirmar pago"}
                </button>
              </div>
            </>
          ) : selectedPayment ? (
            <>
              <dl className="admin-detail-summary">
                <div>
                  <dt>Restaurante</dt>
                  <dd>{selectedPayment.venueName ?? "Sin venue"}</dd>
                </div>
                <div>
                  <dt>Plan</dt>
                  <dd>{selectedPayment.planName ?? selectedPayment.planCode ?? "Sin plan"}</dd>
                </div>
                <div>
                  <dt>Monto</dt>
                  <dd>{formatMoney(selectedPayment.amount, selectedPayment.currency)}</dd>
                </div>
                <div>
                  <dt>Estado</dt>
                  <dd>{selectedPayment.status}</dd>
                </div>
                <div>
                  <dt>Cobertura</dt>
                  <dd>
                    {formatDate(selectedPayment.coveredFrom)} - {formatDate(selectedPayment.coveredUntil)}
                  </dd>
                </div>
                <div>
                  <dt>Confirmado por</dt>
                  <dd>{selectedPayment.confirmedByEmail}</dd>
                </div>
              </dl>

              {selectedPayment.reference ? (
                <p className="admin-paragraph">Referencia: {selectedPayment.reference}</p>
              ) : null}
              {selectedPayment.notes ? <p className="admin-paragraph">Notas: {selectedPayment.notes}</p> : null}
              {selectedPayment.voidReason ? <p className="admin-paragraph">Anulación: {selectedPayment.voidReason}</p> : null}

              {selectedPayment.status !== "voided" ? (
                <>
                  <label className="admin-field">
                    <span>Razón de anulación</span>
                    <input
                      className="admin-input"
                      value={voidReason}
                      onChange={(event) => setVoidReason(event.target.value)}
                      placeholder="Motivo interno"
                    />
                  </label>
                  <div className="admin-detail-actions">
                    <button
                      className="admin-button admin-button-ghost"
                      type="button"
                      onClick={() => void voidPayment(selectedPayment.id)}
                      disabled={saving === `void-payment-${selectedPayment.id}`}
                    >
                      {saving === `void-payment-${selectedPayment.id}` ? "Anulando..." : "Anular pago"}
                    </button>
                  </div>
                </>
              ) : null}
            </>
          ) : (
            <div className="admin-empty-inline">Selecciona un pago o confirma uno nuevo.</div>
          )}
        </article>
      </section>
    </div>
  );
}
