import { redirect } from "next/navigation";
import { AdminPlatformPanel } from "../../../components/admin-platform-panel";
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
    );
  }

  return <AdminPlatformPanel data={platform} />;
}
