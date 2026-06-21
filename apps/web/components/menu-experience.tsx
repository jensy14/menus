"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import {
  addCartItem,
  createGuestSession,
  getVenueMenu,
  likeMenuItem,
  requestWaiter,
  submitOrder,
  type CartItemResponse,
  type QrLookupResponse,
  type VenueMenuResponse
} from "../lib/api";

type MenuExperienceProps = {
  code: string;
  venue: QrLookupResponse["venue"];
  table: QrLookupResponse["table"];
  initialMenu: VenueMenuResponse;
};

type CartLine = {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  etaMinutes: number;
};

type NoticeState = {
  tone: "idle" | "success" | "error" | "info";
  text: string;
};

const sortOptions: Array<"latest" | "popular"> = ["latest", "popular"];

export function MenuExperience({ code, venue, table, initialMenu }: MenuExperienceProps) {
  const [menu, setMenu] = useState(initialMenu);
  const [sort, setSort] = useState<"latest" | "popular">(
    initialMenu.sort === "popular" ? "popular" : "latest"
  );
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [activeCategory, setActiveCategory] = useState(
    initialMenu.categories[0]?.id ?? "all"
  );
  const [cart, setCart] = useState<CartLine[]>([]);
  const [notice, setNotice] = useState<NoticeState>({ tone: "idle", text: "" });
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const storageKey = `menus-session:${code}`;
    const stored = window.localStorage.getItem(storageKey);

    if (stored) {
      setSessionId(stored);
      setSessionReady(true);
      return;
    }

    let cancelled = false;

    createGuestSession(code)
      .then((response) => {
        if (cancelled) {
          return;
        }

        window.localStorage.setItem(storageKey, response.sessionId);
        setSessionId(response.sessionId);
        setSessionReady(true);
        setNotice({
          tone: "success",
          text: `Sesión lista para ${table.label}.`
        });
      })
      .catch((error: Error) => {
        if (cancelled) {
          return;
        }

        setSessionReady(true);
        setNotice({
          tone: "error",
          text: error.message
        });
      });

    return () => {
      cancelled = true;
    };
  }, [code, table.label]);

  useEffect(() => {
    if (!activeCategory && menu.categories.length > 0) {
      setActiveCategory(menu.categories[0].id);
    }
  }, [activeCategory, menu.categories]);

  const cartItems = cart.reduce((count, item) => count + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const estimatedMinutes =
    cart.length === 0
      ? 0
      : Math.max(...cart.map((item) => item.etaMinutes));

  const visibleItems =
    activeCategory === "all"
      ? menu.items
      : menu.items.filter((item) => item.categoryId === activeCategory);

  async function refreshMenu(nextSort: "latest" | "popular") {
    if (nextSort === sort) {
      return;
    }

    setNotice({
      tone: "info",
      text: nextSort === "popular" ? "Ordenando por favoritos." : "Ordenando por últimos."
    });
    startTransition(() => {
      void (async () => {
        try {
          const nextMenu = await getVenueMenu(venue.id, nextSort);
          setMenu(nextMenu);
          setActiveCategory(nextMenu.categories[0]?.id ?? "all");
          setSort(nextSort);
        } catch (error) {
          const message = error instanceof Error ? error.message : "No se pudo cargar el menú";
          setNotice({ tone: "error", text: message });
        }
      })();
    });
  }

  async function handleAddItem(itemId: string) {
    if (!sessionId) {
      setNotice({
        tone: "info",
        text: "Preparando tu sesión..."
      });
      return;
    }

    setPendingItemId(itemId);
    try {
      const response = await addCartItem(sessionId, itemId, 1);
      setCart(
        response.items.map((item: CartItemResponse) => ({
          id: item.id,
          menuItemId: item.menuItemId,
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          etaMinutes: item.etaMinutes
        }))
      );
      setNotice({
        tone: "success",
        text: "Plato agregado al carrito."
      });
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "No se pudo agregar el plato"
      });
    } finally {
      setPendingItemId(null);
    }
  }

  async function handleSubmitOrder() {
    if (!sessionId) {
      setNotice({
        tone: "info",
        text: "Aún estamos preparando tu sesión."
      });
      return;
    }

    setPendingAction("order");
    try {
      const response = await submitOrder(sessionId);
      setCart([]);
      setNotice({
        tone: "success",
        text: `Orden enviada correctamente (${response.orderId.slice(0, 6)}).`
      });
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "No se pudo enviar la orden"
      });
    } finally {
      setPendingAction(null);
    }
  }

  async function handleWaiterRequest(type: "call_waiter" | "request_bill") {
    if (!sessionId) {
      setNotice({
        tone: "info",
        text: "Aún estamos preparando tu sesión."
      });
      return;
    }

    setPendingAction(type);
    try {
      await requestWaiter(sessionId, type);
      setNotice({
        tone: "success",
        text:
          type === "call_waiter"
            ? "El mesero fue notificado."
            : "La cuenta fue solicitada."
      });
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "No se pudo enviar la solicitud"
      });
    } finally {
      setPendingAction(null);
    }
  }

  async function handleLike(itemId: string) {
    if (!sessionId) {
      setNotice({
        tone: "info",
        text: "Aún estamos preparando tu sesión."
      });
      return;
    }

    try {
      const response = await likeMenuItem(sessionId, itemId);
      setMenu((current) => ({
        ...current,
        items: current.items.map((item) =>
          item.id === itemId ? { ...item, likes: response.likes } : item
        )
      }));
      setNotice({
        tone: "success",
        text: "Like registrado."
      });
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "No se pudo registrar el like"
      });
    }
  }

  async function handleShare(itemId: string, itemName: string) {
    const link = `${window.location.origin}/menu/${code}?item=${itemId}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: itemName,
          text: `Mira este plato de ${venue.name}`,
          url: link
        });
        return;
      } catch {
        // Ignore share cancellation and fall back to clipboard.
      }
    }

    await navigator.clipboard.writeText(link);
    setNotice({
      tone: "success",
      text: "Enlace copiado para compartir."
    });
  }

  return (
    <main className="menu-shell">
      <section className="menu-hero">
        <div className="menu-hero-copy">
          <p className="eyebrow">Mesa {table.label}</p>
          <h1>{venue.name}</h1>
          <p className="lede">
            Escanea, pide sin esperar y descubre platos con una experiencia social, rápida y
            directa.
          </p>
          <div className="menu-hero-actions">
            <Link className="primary" href="/menu/qr-sunset-12">
              Ver demo
            </Link>
            <button className="secondary" onClick={() => handleWaiterRequest("call_waiter")}>
              Llamar mesero
            </button>
          </div>
        </div>
        <div className="menu-meta-card">
          <span className="menu-meta-label">Estado</span>
          <strong>{sessionReady ? "Sesión lista" : "Preparando sesión..."}</strong>
          <span className="menu-meta-line">
            {table.area ? `${table.area} · ` : ""}
            {venue.kind === "foodpark" ? "Food park" : "Restaurante"}
          </span>
          <span className="menu-meta-line">ETA carrito: {estimatedMinutes || 0} min</span>
        </div>
      </section>

      <section className={`notice notice-${notice.tone}`} aria-live="polite">
        {notice.text || "Todo listo para pedir desde la mesa."}
      </section>

      <section className="menu-toolbar">
        <div className="menu-sort">
          {sortOptions.map((option) => (
            <button
              key={option}
              className={option === sort ? "pill pill-active" : "pill"}
              onClick={() => refreshMenu(option)}
              disabled={isPending}
            >
              {option === "latest" ? "Últimos" : "Favoritos"}
            </button>
          ))}
        </div>
        <button className="pill pill-soft" onClick={() => setActiveCategory("all")}>
          Ver todo
        </button>
      </section>

      <section className="stories stories-wide">
        {menu.categories.map((category) => (
          <button
            key={category.id}
            className={activeCategory === category.id ? "story story-active" : "story"}
            onClick={() => setActiveCategory(category.id)}
          >
            <span className="story-emoji">{category.emoji || "•"}</span>
            <span>{category.name}</span>
          </button>
        ))}
      </section>

      <section className="menu-layout">
        <div className="feed feed-menu">
          {visibleItems.map((item) => (
            <article key={item.id} className="post post-menu">
              <div className="post-media">
                <div className="media-badge">
                  {item.media.length > 1 ? "Carrusel" : item.media[0]?.type ?? "image"}
                </div>
                <div className="media-strip" aria-label={`${item.name} media`}>
                  {item.media.map((media, index) => (
                    <div key={`${item.id}-${index}`} className="media-frame media-frame-mini">
                      <div className="media-placeholder">
                        <span>{media.type.toUpperCase()}</span>
                        <span>{media.alt}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="post-body">
                <div className="post-head">
                  <div>
                    <h2>{item.name}</h2>
                    <p className="post-subtitle">{item.description}</p>
                  </div>
                  <strong>${item.price.toFixed(2)}</strong>
                </div>
                <div className="post-actions">
                  <button
                    className="primary small"
                    onClick={() => handleAddItem(item.id)}
                    disabled={pendingItemId === item.id}
                  >
                    {pendingItemId === item.id ? "Agregando..." : "Agregar"}
                  </button>
                  <button className="ghost small" onClick={() => handleShare(item.id, item.name)}>
                    Compartir
                  </button>
                  <button className="ghost small" onClick={() => handleLike(item.id)}>
                    Like
                  </button>
                </div>
                <div className="post-meta">
                  <span>♥ {item.likes}</span>
                  <span>Pedidos {item.ordersCount}</span>
                  <span>ETA {item.etaMinutes} min</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        <aside className="cart cart-sticky">
          <div className="cart-head">
            <h3>Carrito</h3>
            <span>{cartItems} items</span>
          </div>

          {cart.length === 0 ? (
            <p className="cart-empty">Aún no agregaste platos.</p>
          ) : (
            <>
              <div className="cart-lines">
                {cart.map((item) => (
                  <div key={item.id} className="cart-row">
                    <span>
                      {item.name}
                      <small>x{item.quantity}</small>
                    </span>
                    <strong>${(item.unitPrice * item.quantity).toFixed(2)}</strong>
                  </div>
                ))}
              </div>
              <div className="cart-total">
                <span>Total estimado</span>
                <strong>${cartTotal.toFixed(2)}</strong>
              </div>
              <div className="cart-total">
                <span>ETA aproximado</span>
                <strong>{estimatedMinutes} min</strong>
              </div>
            </>
          )}

          <button className="primary" onClick={handleSubmitOrder} disabled={!sessionReady || cart.length === 0}>
            {pendingAction === "order" ? "Enviando..." : "Enviar orden"}
          </button>
          <button
            className="secondary"
            onClick={() => handleWaiterRequest("call_waiter")}
            disabled={!sessionReady}
          >
            {pendingAction === "call_waiter" ? "Avisando..." : "Llamar mesero"}
          </button>
          <button
            className="ghost"
            onClick={() => handleWaiterRequest("request_bill")}
            disabled={!sessionReady}
          >
            {pendingAction === "request_bill" ? "Pidiendo..." : "Solicitar cuenta"}
          </button>
        </aside>
      </section>
    </main>
  );
}
