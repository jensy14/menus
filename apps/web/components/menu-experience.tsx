"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  botanaBrand,
  getBotanaCategoryVisual,
  getBotanaItemVisual
} from "@menus/shared";
import {
  addCartItem,
  createGuestSession,
  getCart,
  getVenueMenu,
  likeMenuItem,
  removeCartItem,
  requestWaiter,
  submitOrder,
  updateCartItem,
  type CartItemResponse,
  type CartResponse,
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
  notes: string;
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
  const [activeCategory, setActiveCategory] = useState(initialMenu.categories[0]?.id ?? "all");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [notice, setNotice] = useState<NoticeState>({ tone: "idle", text: "" });
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [pendingCartItemId, setPendingCartItemId] = useState<string | null>(null);
  const [activeMediaByItem, setActiveMediaByItem] = useState<Record<string, number>>({});
  const [isPending, startTransition] = useTransition();
  const noteSaveTimers = useRef<Record<string, number>>({});
  const cartRef = useRef<CartLine[]>([]);
  const isBotanaDemo = venue.id === botanaBrand.venueId;
  const displayVenueName = isBotanaDemo ? botanaBrand.venueName : venue.name;
  const displayVenueKind = venue.kind === "foodpark" ? "Food park" : "Restaurante";

  const displayCategories = menu.categories.map((category, index) => {
    const visual = isBotanaDemo ? getBotanaCategoryVisual(category.name, index) : null;

    return {
      ...category,
      displayName: visual?.name ?? category.name,
      displayEmoji: visual?.emoji ?? category.emoji,
      displayBadge: visual?.badge ?? category.name
    };
  });

  const displayItems = menu.items.map((item) => {
    const visual = isBotanaDemo ? getBotanaItemVisual(item.name) : null;
    const displayPrice = visual?.offerPrice ?? item.offerPrice ?? visual?.price ?? item.price;
    const displayListPrice = visual?.price ?? item.price;

    return {
      ...item,
      displayName: visual?.name ?? item.name,
      displayDescription: visual?.description ?? item.description,
      displayLongDescription: visual?.descriptionLong ?? item.descriptionLong,
      displayIngredients: visual?.ingredients ?? item.ingredients,
      displayAllergens: visual?.allergens ?? item.allergens,
      displayCalories: visual?.calories ?? item.calories,
      displayOfferPrice: visual?.offerPrice ?? item.offerPrice,
      displayOfferLabel: visual?.offerLabel ?? item.offerLabel,
      displayFeatured: visual?.featured ?? item.featured,
      displaySortOrder: visual?.sortOrder ?? item.sortOrder,
      displayPrice,
      displayListPrice,
      displayLikes: item.likes,
      displayEtaMinutes: visual?.etaMinutes ?? item.etaMinutes,
      displayMedia: visual?.media.length ? visual.media : item.media,
      displayBadge:
        visual?.badge ??
        item.offerLabel ??
        (item.media.length > 1 ? "Carrusel" : item.media[0]?.type ?? "image")
    };
  });

  const displayItemById = new Map(displayItems.map((item) => [item.id, item] as const));

  function mapCartItems(items: CartItemResponse[]) {
    return items.map((item) => {
      const presentation = displayItemById.get(item.menuItemId);

      return {
        id: item.id,
        menuItemId: item.menuItemId,
        name: presentation?.displayName ?? item.name,
        quantity: item.quantity,
        unitPrice: presentation?.displayPrice ?? item.unitPrice,
        etaMinutes: presentation?.displayEtaMinutes ?? item.etaMinutes,
        notes: item.notes ?? ""
      };
    });
  }

  function clearNoteSaveTimer(itemId: string) {
    const timer = noteSaveTimers.current[itemId];
    if (timer) {
      window.clearTimeout(timer);
      delete noteSaveTimers.current[itemId];
    }
  }

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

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

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    let cancelled = false;

    getCart(sessionId)
      .then((response: CartResponse) => {
        if (cancelled) {
          return;
        }

        setCart(mapCartItems(response.items));
      })
      .catch(() => {
        if (!cancelled) {
          setCart([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  useEffect(() => {
    if (!isCartOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isCartOpen]);

  useEffect(() => {
    if (!isCartOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCartOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCartOpen]);

  useEffect(() => {
    return () => {
      Object.keys(noteSaveTimers.current).forEach((itemId) => {
        const timer = noteSaveTimers.current[itemId];
        if (timer) {
          window.clearTimeout(timer);
        }
        delete noteSaveTimers.current[itemId];
      });
    };
  }, []);

  const cartItems = cart.reduce((count, item) => count + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const estimatedMinutes = cart.length === 0 ? 0 : Math.max(...cart.map((item) => item.etaMinutes));

  function getActiveMediaIndex(itemId: string, totalMedia: number) {
    const currentIndex = activeMediaByItem[itemId] ?? 0;
    if (totalMedia <= 0) {
      return 0;
    }

    return Math.min(currentIndex, totalMedia - 1);
  }

  function setActiveMedia(itemId: string, nextIndex: number, totalMedia: number) {
    if (totalMedia <= 0) {
      return;
    }

    const normalizedIndex = ((nextIndex % totalMedia) + totalMedia) % totalMedia;
    setActiveMediaByItem((current) => ({ ...current, [itemId]: normalizedIndex }));
  }

  function renderMediaAsset(
    media: { type: string; src: string; alt: string } | undefined,
    fallbackAlt: string,
    loading: "eager" | "lazy",
    mode: "main" | "thumb" = "main"
  ) {
    if (!media) {
      return (
        <div className="media-placeholder">
          <strong>{fallbackAlt}</strong>
        </div>
      );
    }

    if (media.type === "video") {
      if (mode === "thumb") {
        return <video className="media-image" playsInline muted preload="metadata" src={media.src} />;
      }

      return (
        <video className="media-image" controls playsInline preload="metadata">
          <source src={media.src} />
        </video>
      );
    }

    return <img className="media-image" src={media.src} alt={media.alt || fallbackAlt} loading={loading} />;
  }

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
      setCart(mapCartItems(response.items));
      setIsCartOpen(true);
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

  async function persistCartItem(itemId: string, nextValues: { quantity?: number; notes?: string | null }) {
    if (!sessionId) {
      return;
    }

    setPendingCartItemId(itemId);
    try {
      const response = await updateCartItem(sessionId, itemId, nextValues);
      setCart(mapCartItems(response.items));
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "No se pudo actualizar el carrito"
      });
    } finally {
      setPendingCartItemId(null);
    }
  }

  async function handleCartQuantityChange(itemId: string, nextQuantity: number) {
    const currentItem = cart.find((item) => item.id === itemId);
    if (!currentItem) {
      return;
    }

    if (nextQuantity <= 0) {
      clearNoteSaveTimer(itemId);
      await handleRemoveCartItem(itemId);
      return;
    }

    clearNoteSaveTimer(itemId);
    setCart((current) =>
      current.map((item) => (item.id === itemId ? { ...item, quantity: nextQuantity } : item))
    );
    await persistCartItem(itemId, { quantity: nextQuantity, notes: currentItem.notes || null });
  }

  function handleCartNotesChange(itemId: string, notes: string) {
    clearNoteSaveTimer(itemId);
    setCart((current) => current.map((item) => (item.id === itemId ? { ...item, notes } : item)));

    noteSaveTimers.current[itemId] = window.setTimeout(() => {
      const latestItem = cartRef.current.find((item) => item.id === itemId);
      if (!latestItem) {
        return;
      }

      void persistCartItem(itemId, {
        quantity: latestItem.quantity,
        notes: latestItem.notes || null
      });
    }, 500);
  }

  async function handleCartNotesBlur(itemId: string) {
    clearNoteSaveTimer(itemId);
    const currentItem = cart.find((item) => item.id === itemId);
    if (!currentItem) {
      return;
    }

    await persistCartItem(itemId, { quantity: currentItem.quantity, notes: currentItem.notes || null });
  }

  async function handleRemoveCartItem(itemId: string) {
    if (!sessionId) {
      return;
    }

    clearNoteSaveTimer(itemId);
    setPendingCartItemId(itemId);
    try {
      const response = await removeCartItem(sessionId, itemId);
      setCart(mapCartItems(response.items));
      setNotice({
        tone: "info",
        text: "Plato eliminado del carrito."
      });
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "No se pudo eliminar el plato"
      });
    } finally {
      setPendingCartItemId(null);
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
      Object.keys(noteSaveTimers.current).forEach((itemId) => clearNoteSaveTimer(itemId));
      await Promise.all(
        cart.map((item) =>
          updateCartItem(sessionId, item.id, {
            quantity: item.quantity,
            notes: item.notes || null
          })
        )
      );
      const response = await submitOrder(sessionId);
      setCart([]);
      setIsCartOpen(false);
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
        text: type === "call_waiter" ? "El mesero fue notificado." : "La cuenta fue solicitada."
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
          text: `Mira este plato de ${displayVenueName}`,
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
          <div className="menu-hero-top">
            <div className="menu-brand-row">
              <img className="menu-brand-logo" src={botanaBrand.assets.mark} alt="Botana" />
              <div>
                <p className="eyebrow">Mesa {table.label}</p>
                <h1>{displayVenueName}</h1>
              </div>
            </div>
            <button
              className="cart-trigger"
              type="button"
              aria-label={`Abrir carrito con ${cartItems} productos`}
              aria-haspopup="dialog"
              aria-expanded={isCartOpen}
              onClick={() => setIsCartOpen(true)}
            >
              <span className="cart-trigger-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" role="presentation" focusable="false">
                  <path d="M6 6h15l-1.5 7.5H8.4L7.6 9H5.2L4.5 6H2V4h3.1a1 1 0 0 1 .97.76L6.5 6ZM8.8 15a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Zm8.9 0a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Z" />
                </svg>
              </span>
              <span className="cart-trigger-label">Carrito</span>
              <strong className="cart-trigger-count">{cartItems}</strong>
            </button>
          </div>
          <p className="lede">
            Empanadas artesanales, pedido social y servicio directo desde la mesa, con estética
            tipo Instagram.
          </p>
          <div className="menu-hero-actions">
            <Link className="primary" href="/menu/qr-sunset-12">
              Ver carta Botana
            </Link>
            <button className="secondary" onClick={() => handleWaiterRequest("call_waiter")}>
              Llamar mesero
            </button>
            <button className="ghost" onClick={() => handleWaiterRequest("request_bill")}>
              Solicitar cuenta
            </button>
          </div>
        </div>
        <div className="menu-meta-card">
          <div className="menu-meta-brand">
            <img src={botanaBrand.assets.logo} alt="Botana" />
          </div>
          <span className="menu-meta-label">Estado</span>
          <strong>{sessionReady ? "Sesión lista" : "Preparando sesión..."}</strong>
          <span className="menu-meta-line">
            {table.area ? `${table.area} · ` : ""}
            {displayVenueKind}
          </span>
          <span className="menu-meta-line">ETA carrito: {estimatedMinutes || 0} min</span>
          <span className="menu-meta-line">Sucursal demo: {displayVenueName}</span>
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
        {displayCategories.map((category) => (
          <button
            key={category.id}
            className={activeCategory === category.id ? "story story-active" : "story"}
            onClick={() => setActiveCategory(category.id)}
          >
            <span className="story-emoji">{category.displayEmoji || "•"}</span>
            <span>{category.displayName}</span>
            <small>{category.displayBadge}</small>
          </button>
        ))}
      </section>

      <section className="menu-layout">
        <div className="feed feed-menu">
          {displayItems
            .filter((item) => (activeCategory === "all" ? true : item.categoryId === activeCategory))
            .map((item) => (
              <article key={item.id} className="post post-menu">
                {(() => {
                  const activeMediaIndex = getActiveMediaIndex(item.id, item.displayMedia.length);
                  const primaryMedia = item.displayMedia[activeMediaIndex];

                  return (
                    <>
                      <div className="post-media">
                        <div className="media-badge">{item.displayBadge}</div>
                        <div className="media-carousel" aria-label={`${item.displayName} media`}>
                          <div className="media-frame media-frame-main">
                            {renderMediaAsset(primaryMedia, item.displayName, "eager", "main")}
                            {item.displayMedia.length > 1 ? (
                              <>
                                <button
                                  className="media-carousel-control media-carousel-control-prev"
                                  type="button"
                                  aria-label={`Ver media anterior de ${item.displayName}`}
                                  onClick={() =>
                                    setActiveMedia(item.id, activeMediaIndex - 1, item.displayMedia.length)
                                  }
                                >
                                  ‹
                                </button>
                                <button
                                  className="media-carousel-control media-carousel-control-next"
                                  type="button"
                                  aria-label={`Ver media siguiente de ${item.displayName}`}
                                  onClick={() =>
                                    setActiveMedia(item.id, activeMediaIndex + 1, item.displayMedia.length)
                                  }
                                >
                                  ›
                                </button>
                                <div className="media-carousel-counter">
                                  {activeMediaIndex + 1}/{item.displayMedia.length}
                                </div>
                              </>
                            ) : null}
                          </div>
                        </div>
                        {item.displayMedia.length > 1 ? (
                          <div className="media-strip" aria-label={`${item.displayName} galería`}>
                            {item.displayMedia.map((media, index) => (
                              <button
                                key={`${item.id}-${index}`}
                                type="button"
                                className={
                                  index === activeMediaIndex
                                    ? "media-frame media-frame-mini media-frame-thumb is-active"
                                    : "media-frame media-frame-mini media-frame-thumb"
                                }
                                aria-label={`Ver media ${index + 1} de ${item.displayName}`}
                                aria-pressed={index === activeMediaIndex}
                                onClick={() => setActiveMedia(item.id, index, item.displayMedia.length)}
                              >
                                {renderMediaAsset(media, item.displayName, "lazy", "thumb")}
                                <span className="media-frame-thumb-badge">
                                  {media.type === "video" ? "Video" : `Foto ${index + 1}`}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      <div className="post-body">
                        <div className="post-head">
                          <div>
                            <h2>{item.displayName}</h2>
                            <p className="post-subtitle">{item.displayDescription}</p>
                          </div>
                          <div className="post-price-stack">
                            {item.displayPrice !== item.displayListPrice ? (
                              <span className="post-price-list">${item.displayListPrice.toFixed(2)}</span>
                            ) : null}
                            <strong>${item.displayPrice.toFixed(2)}</strong>
                          </div>
                        </div>
                        <div className="post-badges">
                          {item.displayFeatured ? <span className="media-badge">Destacado</span> : null}
                          {item.displayOfferLabel ? <span className="media-badge">{item.displayOfferLabel}</span> : null}
                          <span className="media-badge">{item.displayCalories ?? 0} cal</span>
                        </div>
                        <div className="post-actions">
                          <button
                            className="primary small"
                            onClick={() => handleAddItem(item.id)}
                            disabled={pendingItemId === item.id}
                          >
                            {pendingItemId === item.id ? "Agregando..." : "Agregar"}
                          </button>
                          <button
                            className="ghost small"
                            onClick={() => handleShare(item.id, item.displayName)}
                          >
                            Compartir
                          </button>
                          <button className="ghost small" onClick={() => handleLike(item.id)}>
                            Like
                          </button>
                        </div>
                        <div className="post-meta">
                          <span>♥ {item.displayLikes}</span>
                          <span>Pedidos {item.ordersCount}</span>
                          <span>ETA {item.displayEtaMinutes} min</span>
                        </div>
                        <details className="menu-item-details">
                          <summary>Ver ingredientes y alérgenos</summary>
                          <div className="menu-item-details-body">
                            <p>{item.displayLongDescription}</p>
                            <div className="menu-item-detail-grid">
                              <div>
                                <strong>Ingredientes</strong>
                                <p>{item.displayIngredients.length ? item.displayIngredients.join(" · ") : "No especificados"}</p>
                              </div>
                              <div>
                                <strong>Alérgenos</strong>
                                <p>{item.displayAllergens.length ? item.displayAllergens.join(" · ") : "No especificados"}</p>
                              </div>
                              <div>
                                <strong>Calorías</strong>
                                <p>{item.displayCalories ?? "No disponible"} kcal</p>
                              </div>
                              <div>
                                <strong>Orden visual</strong>
                                <p>{item.displaySortOrder}</p>
                              </div>
                            </div>
                          </div>
                        </details>
                      </div>
                    </>
                  );
                })()}
              </article>
            ))}
        </div>
      </section>

      {isCartOpen ? (
        <div className="menu-modal-backdrop" role="presentation" onClick={() => setIsCartOpen(false)}>
          <section
            className="menu-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="menu-modal-head">
              <div>
                <p className="eyebrow">Carrito</p>
                <h2 id="cart-modal-title">Revisar pedido</h2>
                <p className="menu-modal-subtitle">
                  Ajusta cantidades, escribe un comentario por plato y confirma la orden cuando
                  esté lista.
                </p>
              </div>
              <button className="ghost small" onClick={() => setIsCartOpen(false)}>
                Cerrar
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="menu-modal-empty">
                <p className="cart-empty">Aún no agregaste platos.</p>
                <button className="primary" onClick={() => setIsCartOpen(false)}>
                  Seguir mirando platos
                </button>
              </div>
            ) : (
              <>
                <div className="cart-lines cart-modal-lines">
                  {cart.map((item) => (
                    <article key={item.id} className="cart-modal-item">
                      <div className="cart-modal-item-head">
                        <div>
                          <strong>{item.name}</strong>
                          <span>
                            {item.etaMinutes} min · ${item.unitPrice.toFixed(2)} c/u
                          </span>
                        </div>
                        <strong>${(item.unitPrice * item.quantity).toFixed(2)}</strong>
                      </div>

                      <div className="cart-modal-controls">
                        <div className="quantity-stepper">
                          <button
                            className="ghost small"
                            onClick={() => void handleCartQuantityChange(item.id, item.quantity - 1)}
                            disabled={pendingCartItemId === item.id}
                          >
                            -
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            className="ghost small"
                            onClick={() => void handleCartQuantityChange(item.id, item.quantity + 1)}
                            disabled={pendingCartItemId === item.id}
                          >
                            +
                          </button>
                        </div>
                        <button
                          className="ghost small"
                          onClick={() => void handleRemoveCartItem(item.id)}
                          disabled={pendingCartItemId === item.id}
                        >
                          Eliminar
                        </button>
                      </div>

                      <label className="cart-note-field">
                        <span>Comentario para cocina</span>
                        <textarea
                          value={item.notes}
                          onChange={(event) => void handleCartNotesChange(item.id, event.target.value)}
                          onBlur={() => void handleCartNotesBlur(item.id)}
                          placeholder="Sin cebolla, bien picante, salsa aparte..."
                          rows={3}
                        />
                      </label>
                    </article>
                  ))}
                </div>

                <div className="cart-summary-grid">
                  <div className="cart-total">
                    <span>Total estimado</span>
                    <strong>${cartTotal.toFixed(2)}</strong>
                  </div>
                  <div className="cart-total">
                    <span>ETA aproximado</span>
                    <strong>{estimatedMinutes} min</strong>
                  </div>
                  <div className="cart-summary-actions">
                    <button
                      className="primary"
                      onClick={() => void handleSubmitOrder()}
                      disabled={!sessionReady || cart.length === 0 || pendingAction === "order"}
                    >
                      {pendingAction === "order" ? "Enviando..." : "Enviar orden"}
                    </button>
                    <button
                      className="secondary"
                      onClick={() => void handleWaiterRequest("call_waiter")}
                      disabled={!sessionReady}
                    >
                      {pendingAction === "call_waiter" ? "Avisando..." : "Llamar mesero"}
                    </button>
                    <button
                      className="ghost"
                      onClick={() => void handleWaiterRequest("request_bill")}
                      disabled={!sessionReady}
                    >
                      {pendingAction === "request_bill" ? "Pidiendo..." : "Solicitar cuenta"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      ) : null}
    </main>
  );
}
