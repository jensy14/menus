import Link from "next/link";
import { demoCategories, demoMenuItems, demoVenue } from "@menus/shared/prototype";
import { botanaBrand } from "@menus/shared";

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
          <div className="brand-lockup">
            <img className="brand-mark" src={botanaBrand.assets.mark} alt="Botana" />
            <div>
              <p className="eyebrow">QR menu social</p>
              <h1>{demoVenue.name}</h1>
            </div>
          </div>
          <p className="lede">
            Una experiencia tipo Instagram para pedir desde mesa, llamar al mesero y descubrir los
            platos más queridos de Botana.
          </p>
          <div className="hero-actions">
            <Link className="primary" href="/menu/qr-sunset-12">
              Abrir menú
            </Link>
            <button className="secondary">Descargar app</button>
            <Link className="ghost" href="/login">
              Entrar al panel
            </Link>
          </div>
        </div>
        <div className="qr-card hero-card">
          <div className="hero-card-top">
            <img className="qr-logo" src={botanaBrand.assets.logo} alt="Botana" />
            <span className="qr-label">Mesa 12</span>
          </div>
          <div className="hero-media-grid" aria-hidden="true">
            <img src={botanaBrand.assets.empanadasQueso} alt="" />
            <img src={botanaBrand.assets.empanadasPollo} alt="" />
            <img src={botanaBrand.assets.spot} alt="" />
            <img src={botanaBrand.assets.order} alt="" />
          </div>
          <span className="qr-foot">Escanea y pide sin esperar</span>
          <Link className="ghost" href="/login">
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
              <div className="media-frame media-frame-main">
                {item.media[0]?.type === "video" ? (
                  <video className="media-image" controls playsInline preload="metadata">
                    <source src={item.media[0].src} />
                  </video>
                ) : (
                  <img className="media-image" src={item.media[0].src} alt={item.media[0].alt} />
                )}
              </div>
              {item.media.length > 1 ? (
                <div className="media-strip">
                  {item.media.slice(1).map((media, index) => (
                    <div key={`${item.id}-${index}`} className="media-frame media-frame-mini">
                      <img className="media-image" src={media.src} alt={media.alt} loading="lazy" />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="post-body">
              <div className="post-head">
                <h2>{item.name}</h2>
                <strong>${item.price.toFixed(2)}</strong>
              </div>
              <p className="post-subtitle">{item.description}</p>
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
          <span>Empanada de Queso Fundido</span>
          <span>2</span>
        </div>
        <div className="cart-row">
          <span>Batida de Mango Botana</span>
          <span>1</span>
        </div>
        <div className="cart-total">
          <span>Total estimado</span>
          <strong>$22.50</strong>
        </div>
        <button className="primary">Enviar orden</button>
        <button className="secondary">Llamar mesero</button>
        <button className="ghost">Solicitar cuenta</button>
      </aside>
    </main>
  );
}
