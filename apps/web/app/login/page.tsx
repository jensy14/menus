import Link from "next/link";
import { redirect } from "next/navigation";
import { getVenueBrand } from "@menus/shared";
import { demoAdminAccounts } from "@menus/shared/admin-auth";
import { AdminLoginForm } from "../../components/admin-login-form";
import { getAdminSession } from "../../lib/admin-session";

export default async function LoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  const platformBrand = getVenueBrand(null);

  return (
    <main className="shell login-shell">
      <section className="hero login-hero">
        <div>
          <p className="eyebrow">Acceso al panel</p>
          <h1>{platformBrand.name}</h1>
          <p className="lede">
            Acceso administrativo para super admin y dueños. La experiencia del comensal sigue separada por QR.
          </p>
          <div className="hero-actions">
            <Link className="secondary" href="/">
              Volver al menú
            </Link>
            <Link className="ghost" href="/menu/qr-sunset-12">
              Probar demo
            </Link>
          </div>
        </div>

        <article className="panel login-help">
          <h2>Accesos rápidos</h2>
          <div className="login-account-list">
            {demoAdminAccounts.map((account) => (
              <div key={account.role} className="login-account">
                <strong>{account.role === "super_admin" ? "Super Admin" : "Dueño"}</strong>
                <span>{account.email}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="auth-grid">
        <AdminLoginForm
          demos={demoAdminAccounts.map((account) => ({
            email: account.email,
            password: account.password,
            name: account.name,
            role: account.role
          }))}
        />

        <article className="panel login-roles">
          <h2>Qué abre cada rol</h2>
          <ul className="list">
            <li><strong>Super Admin:</strong> restaurantes, food parks, suscripciones, cobros y acceso a todos los paneles.</li>
            <li><strong>Dueño:</strong> mesas, áreas, menú, meseros, cocina, pedidos y métricas operativas.</li>
            <li><strong>Comensal:</strong> sigue entrando por QR sin login en la experiencia social.</li>
          </ul>
        </article>
      </section>
    </main>
  );
}
