const metrics = [
  { label: "Órdenes abiertas", value: "7" },
  { label: "Ventas de hoy", value: "$1,240" },
  { label: "Mesas activas", value: "18" },
  { label: "ETA promedio", value: "13m" }
];

const highlights = [
  { label: "Plato más pedido", value: "Pasta Trufada" },
  { label: "Plato con menos salida", value: "Sopa del día" },
  { label: "Top likes", value: "Smash Burger" }
];

export default function AdminPage() {
  return (
    <main className="admin-shell">
      <section className="admin-hero">
        <div>
          <p className="eyebrow">Panel restaurante</p>
          <h1>Control operativo en tiempo real</h1>
          <p className="lede">
            Mesas, pedidos, cocina, meseros y métricas básicas en una vista limpia y rápida.
          </p>
        </div>
        <div className="admin-actions">
          <button className="primary">Crear mesa</button>
          <button className="secondary">Gestionar menú</button>
        </div>
      </section>

      <section className="stats">
        {metrics.map((item) => (
          <article key={item.label} className="stat-card">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </article>
        ))}
      </section>

      <section className="admin-grid">
        <article className="panel">
          <h2>Pedidos recientes</h2>
          <ul className="list">
            <li>Mesa 12 - Pasta Trufada x2</li>
            <li>Mesa 07 - Smash Burger x1</li>
            <li>Mesa 04 - Mojito de Mango x3</li>
          </ul>
        </article>
        <article className="panel">
          <h2>Sentir de clientes</h2>
          <ul className="list">
            {highlights.map((item) => (
              <li key={item.label}>
                <strong>{item.label}:</strong> {item.value}
              </li>
            ))}
          </ul>
        </article>
      </section>
    </main>
  );
}

