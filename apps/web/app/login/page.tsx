import Link from "next/link";
import { redirect } from "next/navigation";
import { demoAdminAccounts } from "@menus/shared/admin-auth";
import { AdminLoginForm } from "../../components/admin-login-form";
import { getAdminSession } from "../../lib/admin-session";

export default async function LoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <main className="shell login-shell login-shell-centered">
      <section className="login-stage">
        <article className="panel login-card">
          <div className="login-card-glow" aria-hidden="true" />
          <div className="login-brand-lockup">
            <div className="login-brand-logo-frame">
              <img className="login-brand-logo" src="/menu-brand.png" alt="Menu" />
            </div>
            <p className="eyebrow">Panel administrativo</p>
            <h1>Acceso profesional para operar tu ecosistema</h1>
            <p className="lede">
              Administra restaurantes, food parks y operaciones desde una experiencia limpia, segura y centrada.
            </p>
          </div>

          <div className="login-card-form">
            <div className="login-card-head">
              <div>
                <p className="login-card-kicker">Iniciar sesión</p>
                <h2>Entra al panel</h2>
              </div>
              <div className="login-card-links">
                <Link className="ghost small" href="/">
                  Volver al menú
                </Link>
                <Link className="secondary small" href="/menu/qr-sunset-12">
                  Ver demo
                </Link>
              </div>
            </div>

            <AdminLoginForm
              demos={demoAdminAccounts.map((account) => ({
                email: account.email,
                password: account.password,
                name: account.name,
                role: account.role
              }))}
            />
          </div>

          <div className="login-demo-strip">
            {demoAdminAccounts.map((account) => (
              <div key={account.email} className="login-demo-chip">
                <span>{account.role === "super_admin" ? "Super Admin" : "Owner Demo"}</span>
                <strong>{account.name}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>
    </main>
  );
}
