import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicVenueDirectory } from "../../lib/api";

type PageProps = {
  searchParams?: Promise<{
    parentId?: string;
  }>;
};

function normalizeHexColor(value: string | null) {
  if (!value) {
    return "#c00310";
  }

  return value.startsWith("#") ? value : `#${value}`;
}

export default async function RestaurantsPage({ searchParams }: PageProps) {
  const params = (await searchParams) ?? {};
  const directory = await getPublicVenueDirectory(params.parentId ?? null).catch(() => null);

  if (!directory) {
    notFound();
  }

  const accent = normalizeHexColor(directory.venues[0]?.baseColor ?? null);

  return (
    <main className="restaurant-directory-shell" style={{ ["--directory-accent" as string]: accent }}>
      <section className="restaurant-directory-hero">
        <div>
          <p className="restaurant-directory-kicker">Directorio público</p>
          <h1>{directory.scope.title}</h1>
          <p className="restaurant-directory-subtitle">{directory.scope.subtitle}</p>
          {directory.scope.parentId ? (
            <Link className="restaurant-directory-reset" href="/restaurantes">
              Ver toda la plataforma
            </Link>
          ) : null}
        </div>

        <div className="restaurant-directory-hero-card">
          <strong>{directory.venues.length}</strong>
          <span>{directory.scope.parentId ? "Restaurantes dentro del food park" : "Restaurantes disponibles"}</span>
        </div>
      </section>

      <section className="restaurant-directory-grid" aria-label="Restaurantes disponibles">
        {directory.venues.length > 0 ? (
          directory.venues.map((venue) => (
            <article key={venue.id} className="restaurant-directory-card">
              <div
                className="restaurant-directory-card-accent"
                style={{ backgroundColor: venue.baseColor ?? accent }}
                aria-hidden="true"
              />
              <div className="restaurant-directory-card-body">
                <div className="restaurant-directory-card-head">
                  <div>
                    <p className="restaurant-directory-card-kicker">
                      {venue.parentName ? venue.parentName : "Plataforma"}
                    </p>
                    <h2>{venue.name}</h2>
                  </div>
                  <span className="restaurant-directory-card-chip">
                    {venue.kind === "foodpark" ? "Food park" : "Restaurante"}
                  </span>
                </div>
                <p className="restaurant-directory-card-city">{venue.city ?? "Ciudad no definida"}</p>

                <div className="restaurant-directory-card-actions">
                  <Link
                    className={`menu-service-button restaurant-directory-button${venue.menuCode ? "" : " is-disabled"}`}
                    href={venue.menuCode ? `/menu/${venue.menuCode}` : "#"}
                    aria-disabled={!venue.menuCode}
                    tabIndex={venue.menuCode ? 0 : -1}
                    onClick={(event) => {
                      if (!venue.menuCode) {
                        event.preventDefault();
                      }
                    }}
                  >
                    <span>{venue.menuCode ? "Abrir menú" : "Sin QR disponible"}</span>
                  </Link>
                </div>
              </div>
            </article>
          ))
        ) : (
          <article className="restaurant-directory-empty">
            <h2>No hay restaurantes para mostrar</h2>
            <p>Este food park todavía no tiene restaurantes activos asociados.</p>
          </article>
        )}
      </section>
    </main>
  );
}
