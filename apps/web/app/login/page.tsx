import { redirect } from "next/navigation";
import { demoAdminAccounts } from "@menus/shared/admin-auth";
import { AdminLoginForm } from "../../components/admin-login-form";
import { getAdminSession } from "../../lib/admin-session";

export default async function LoginPage() {
  const session = await getAdminSession();
  if (session && process.env.NODE_ENV === "production") {
    redirect("/admin");
  }

  return (
    <main className="shell login-shell login-shell-centered">
      <section className="login-stage">
        <article className="login-card">
          <div className="login-card-glow" aria-hidden="true" />
          <div className="login-brand-lockup">
            <div className="login-brand-logo-frame">
              <img className="login-brand-logo" src="/menu-brand.png" alt="Menus SaaS" />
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
        </article>
      </section>
    </main>
  );
}
