import Link from "next/link";
import { demoCategories, demoMenuItems, demoVenue } from "@menus/shared/prototype";

const feedSummary = [
  { label: "Likes hoy", value: "1.2k" },
  { label: "Órdenes", value: "87" },
  { label: "Mesas activas", value: "18" },
  { label: "ETA promedio", value: "13m" }
];

export default function HomePage() {
  return (
    <main className="shell">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">QR menu social</p>
          <h1>{demoVenue.name}</h1>
          <p className="lede">
            Una experiencia tipo Instagram para pedir desde mesa, llamar al mesero y descubrir los
            platos más queridos del restaurante.
          </p>
          <div className="hero-actions">
            <Link className="primary" href="/menu/qr-sunset-12">
              Abrir menú
            </Link>
            <button className="secondary">Descargar app</button>
          </div>
        </div>
        <div className="qr-card">
          <span className="qr-label">Mesa 12</span>
          <div className="qr-grid" aria-hidden="true">
            {Array.from({ length: 64 }).map((_, index) => (
              <span key={index} className={index % 3 === 0 ? "on" : ""} />
            ))}
          </div>
          <span className="qr-foot">Escanea y pide sin esperar</span>
          <Link className="ghost" href="/admin">
            Ir al panel
          </Link>
        </div>
      </section>

      <section className="stats">
        {feedSummary.map((item) => (
          <article key={item.label} className="stat-card">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </article>
        ))}
      </section>

      <section className="stories">
        {demoCategories.map((category) => (
          <article key={category.id} className="story">
            <span className="story-emoji">{category.emoji}</span>
            <span>{category.name}</span>
          </article>
        ))}
      </section>

      <section className="feed">
        {demoMenuItems.map((item) => (
          <article key={item.id} className="post">
            <div className="post-media">
              <div className="media-badge">{item.media.length > 1 ? "Carrusel" : item.media[0].type}</div>
              <div className="media-frame">
                <div className="media-placeholder">
                  <span>{item.name}</span>
                  <span>{item.media.length} media</span>
                </div>
              </div>
            </div>
            <div className="post-body">
              <div className="post-head">
                <h2>{item.name}</h2>
                <strong>${item.price.toFixed(2)}</strong>
              </div>
              <p>{item.description}</p>
              <div className="post-actions">
                <button className="primary small">Agregar</button>
                <button className="ghost small">Compartir</button>
              </div>
              <div className="post-meta">
                <span>♥ {item.likes}</span>
                <span>ETA {item.etaMinutes} min</span>
              </div>
            </div>
          </article>
        ))}
      </section>

      <aside className="cart">
        <div className="cart-head">
          <h3>Carrito</h3>
          <span>3 items</span>
        </div>
        <div className="cart-row">
          <span>Pasta Trufada</span>
          <span>2</span>
        </div>
        <div className="cart-row">
          <span>Mojito de Mango</span>
          <span>1</span>
        </div>
        <div className="cart-total">
          <span>Total estimado</span>
          <strong>$45.00</strong>
        </div>
        <button className="primary">Enviar orden</button>
        <button className="secondary">Llamar mesero</button>
        <button className="ghost">Solicitar cuenta</button>
      </aside>
    </main>
  );
}
