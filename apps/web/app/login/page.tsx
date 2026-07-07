import { redirect } from "next/navigation";
import { AdminLoginForm } from "../../components/admin-login-form";
import { getAdminSession } from "../../lib/admin-session";

export default async function LoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <main className="login-fullscreen-container">
      <div className="login-card-wrapper">
        <header className="login-header">
          <span className="login-logo-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/>
              <path d="M7 2v20"/>
              <path d="M21 15V2v0a5 5 0 0 0-5 5v8c0 1.1.9 2 2 2h3Z"/>
              <path d="M19 17v5"/>
            </svg>
          </span>
          <h1>Menus</h1>
          <p>Acceso de Administración</p>
        </header>
        <AdminLoginForm />
      </div>
    </main>
  );
}
