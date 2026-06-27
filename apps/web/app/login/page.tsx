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
        <article className="login-card">
          <div className="login-card-glow" aria-hidden="true" />
          <div className="login-brand-lockup">
            <div className="login-brand-logo-badge" aria-hidden="true">
              <img className="login-brand-logo" src="/menus/logo-mark.svg" alt="Menus" />
            </div>
            <div className="login-card-form">
              <AdminLoginForm
                demos={demoAdminAccounts.map((account) => ({
                  email: account.email,
                  password: account.password,
                  name: account.name,
                  role: account.role
                }))}
              />
            </div>
          </div>
        </article>
      </section>
    </main>
  );
}
