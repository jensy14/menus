import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession } from "../../lib/admin-session";

export default async function SuperAdminPage() {
  const session = await getAdminSession();
  
  if (!session) {
    redirect("/login");
  }

  if (session.role !== "super_admin") {
    redirect("/admin");
  }

  return (
    <main className="shell" style={{ padding: "40px 20px", display: "grid", gap: "24px", maxWidth: "600px", margin: "0 auto" }}>
      <header className="panel" style={{ padding: "32px", display: "grid", gap: "16px", textAlign: "center" }}>
        <p className="eyebrow" style={{ color: "var(--accent)" }}>Superadmin</p>
        <h1 style={{ fontSize: "2rem" }}>Panel de Plataforma</h1>
        <p className="lede">
          Has iniciado sesión como Super Administrador. Desde aquí podrás gestionar empresas, suscripciones y configuraciones globales de Menus.
        </p>
      </header>

      <section className="panel" style={{ padding: "24px", display: "grid", gap: "12px" }}>
        <h2>Detalles de Sesión</h2>
        <div style={{ display: "grid", gap: "6px" }}>
          <p><strong>Nombre:</strong> {session.name}</p>
          <p><strong>Email:</strong> {session.email}</p>
          <p><strong>Rol:</strong> {session.role}</p>
        </div>
      </section>

      <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
        <Link className="primary" href="/admin" style={{ padding: "12px 24px", borderRadius: "12px" }}>
          Ir al Panel de Restaurante
        </Link>
        <a className="ghost" href="/api/auth/logout" style={{ padding: "12px 24px", borderRadius: "12px", border: "1px solid var(--line)" }}>
          Cerrar Sesión
        </a>
      </div>
    </main>
  );
}
