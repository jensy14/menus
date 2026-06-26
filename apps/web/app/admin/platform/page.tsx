import { redirect } from "next/navigation";
import { getVenueBrand } from "@menus/shared";
import { AdminPlatformPanel } from "../../../components/admin-platform-panel";
import { AdminShell } from "../../../components/admin-shell";
import { getAdminPlatform } from "../../../lib/api";
import { getAdminContext } from "../../../lib/admin-context";

export default async function AdminPlatformPage() {
  const context = await getAdminContext();
  if (!context) {
    redirect("/login");
  }

  const { session, cookieHeader } = context;

  if (session.role !== "super_admin") {
    redirect("/admin");
  }

  const platform = await getAdminPlatform({ cookie: cookieHeader }).catch(() => null);

  if (!platform) {
    return (
      <AdminShell
        session={session}
        restaurantName={getVenueBrand(null).name}
        brandVenueId={null}
        activeSection="platform"
        eyebrow="Plataforma / SaaS"
        title="Gobierno de la plataforma"
        subtitle="Restaurantes, food parks, permisos, suscripciones y acceso a paneles."
      >
        <section className="admin-section">
          <div className="admin-card">
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">Plataforma</p>
                <h3>No pudimos cargar los datos del SaaS</h3>
              </div>
            </div>
            <p className="admin-empty">
              El panel está listo, pero la API no respondió en este momento. Revisa el backend del VPS o vuelve a intentar
              en unos segundos.
            </p>
            <div className="admin-actions">
              <a className="admin-button admin-button-primary" href="/admin/platform">
                Reintentar
              </a>
              <a className="admin-button admin-button-secondary" href="/admin">
                Volver al resumen
              </a>
            </div>
          </div>
        </section>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      session={session}
      restaurantName={getVenueBrand(null).name}
      brandVenueId={null}
      activeSection="platform"
      eyebrow="Plataforma / SaaS"
      title="Gobierno de la plataforma"
      subtitle="Restaurantes, food parks, permisos, suscripciones y acceso a paneles."
    >
      <AdminPlatformPanel data={platform} />
    </AdminShell>
  );
}
