"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { botanaBrand, getBotanaCategoryVisual, getBotanaItemVisual } from "@menus/shared";
import {
  addCartItem,
  createGuestSession,
  getCart,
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

export function MenuExperience({ code, venue, table, initialMenu }: MenuExperienceProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>({ tone: "idle", text: "" });
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [pendingCartItemId, setPendingCartItemId] = useState<string | null>(null);
  const [likesByItem, setLikesByItem] = useState<Record<string, number>>(
    Object.fromEntries(initialMenu.items.map((item) => [item.id, item.likes]))
  );
  const [likedItemIds, setLikedItemIds] = useState<string[]>([]);
  const [activeMediaByItem, setActiveMediaByItem] = useState<Record<string, number>>({});
  const touchStartX = useRef<Record<string, number>>({});
  const noteSaveTimers = useRef<Record<string, number>>({});
  const cartRef = useRef<CartLine[]>([]);
  const isBotanaDemo = venue.id === botanaBrand.venueId;
  const restaurantAccent = initialMenu.venue?.baseColor ?? venue.baseColor ?? botanaBrand.colors.red;
  const accentStyle = { ["--restaurant-accent" as string]: restaurantAccent } as CSSProperties;

  const displayCategories = [
    {
      id: "all",
      displayName: "TODAS"
    },
    {
      id: "top-liked",
      displayName: "TOP LIKES"
    },
    ...initialMenu.categories.map((category, index) => {
      const visual = isBotanaDemo ? getBotanaCategoryVisual(category.name, index) : null;

      return {
        ...category,
        displayName: visual?.name ?? category.name
      };
    })
  ];

  const displayItems = initialMenu.items.map((item) => {
    const visual = isBotanaDemo ? getBotanaItemVisual(item.name) : null;
    const visualPresentation = visual && visual.media.length > 0 ? visual : null;
    const displayPrice = visualPresentation
      ? visualPresentation.offerPrice ?? item.offerPrice ?? visualPresentation.price ?? item.price
      : item.offerPrice ?? item.price;
    const displayListPrice = visualPresentation ? visualPresentation.price ?? item.price : item.price;

    return {
      ...item,
      displayName: visualPresentation ? visualPresentation.name ?? item.name : item.name,
      displayDescription: visualPresentation ? visualPresentation.description ?? item.description : item.description,
      displayLongDescription: visualPresentation
        ? visualPresentation.descriptionLong ?? item.descriptionLong
        : item.descriptionLong,
      displayIngredients: visualPresentation ? visualPresentation.ingredients ?? item.ingredients : item.ingredients,
      displayAllergens: visualPresentation ? visualPresentation.allergens ?? item.allergens : item.allergens,
      displayCalories: visualPresentation ? visualPresentation.calories ?? item.calories : item.calories,
      displayOfferLabel: visualPresentation ? visualPresentation.offerLabel ?? item.offerLabel : item.offerLabel,
      displayFeatured: visualPresentation ? visualPresentation.featured ?? item.featured : item.featured,
      displayPrice,
      displayListPrice,
      displayLikes: likesByItem[item.id] ?? item.likes,
      displayEtaMinutes: visualPresentation ? visualPresentation.etaMinutes ?? item.etaMinutes : item.etaMinutes,
      displayMedia: visualPresentation ? visualPresentation.media ?? item.media : item.media,
      displayBadge:
        (visualPresentation ? visualPresentation.badge : null) ??
        item.offerLabel ??
        (item.media.length > 1 ? "Carrusel" : item.media[0]?.type ?? "image")
    };
  });

  const visibleItems = displayItems
    .filter((item) => (activeCategory === "all" || activeCategory === "top-liked" ? true : item.categoryId === activeCategory))
    .sort((left, right) => {
      if (activeCategory === "top-liked") {
        if (right.displayLikes !== left.displayLikes) {
          return right.displayLikes - left.displayLikes;
        }

        return right.ordersCount - left.ordersCount;
      }

      return 0;
    });

  const displayItemById = new Map(displayItems.map((item) => [item.id, item] as const));
  const selectedItem = selectedItemId ? displayItemById.get(selectedItemId) ?? null : null;

  function getCategoryButtonClassName(categoryId: string) {
    const compact = categoryId === "all" || categoryId === "top-liked";
    const active = activeCategory === categoryId;

    return ["story", compact ? "story-compact" : "", active ? "story-active" : ""].filter(Boolean).join(" ");
  }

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

  function handleMediaTouchStart(itemId: string, clientX: number) {
    touchStartX.current[itemId] = clientX;
  }

  function handleMediaTouchEnd(itemId: string, clientX: number, totalMedia: number) {
    const startX = touchStartX.current[itemId];
    delete touchStartX.current[itemId];

    if (startX == null || totalMedia <= 1) {
      return;
    }

    const deltaX = clientX - startX;
    if (Math.abs(deltaX) < 42) {
      return;
    }

    const currentIndex = getActiveMediaIndex(itemId, totalMedia);
    setActiveMedia(itemId, deltaX < 0 ? currentIndex + 1 : currentIndex - 1, totalMedia);
  }

  function renderMediaAsset(
    media: { type: string; src: string; alt: string } | undefined,
    fallbackAlt: string,
    loading: "eager" | "lazy"
  ) {
    if (!media) {
      return (
        <div className="media-placeholder">
          <strong>{fallbackAlt}</strong>
        </div>
      );
    }

    if (media.type === "video") {
      return (
        <video className="media-image" controls playsInline preload="metadata">
          <source src={media.src} />
        </video>
      );
    }

    return <img className="media-image" src={media.src} alt={media.alt || fallbackAlt} loading={loading} />;
  }

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  useEffect(() => {
    const storageKey = `menus-liked:${code}`;
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) {
      return;
    }

    try {
      const parsed = JSON.parse(stored) as string[];
      if (Array.isArray(parsed)) {
        setLikedItemIds(parsed);
      }
    } catch {
      window.localStorage.removeItem(storageKey);
    }
  }, [code]);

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
          text: `Mesa ${table.label} lista para pedir.`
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
    if (!isCartOpen && !selectedItem) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isCartOpen, selectedItem]);

  useEffect(() => {
    if (!isCartOpen && !selectedItem) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCartOpen(false);
        setSelectedItemId(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCartOpen, selectedItem]);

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
      setSelectedItemId(null);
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
      setLikesByItem((current) => ({ ...current, [itemId]: response.likes }));
      setLikedItemIds((current) => {
        if (current.includes(itemId)) {
          return current;
        }

        const next = [...current, itemId];
        window.localStorage.setItem(`menus-liked:${code}`, JSON.stringify(next));
        return next;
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
        // noop
      }
    }

    await navigator.clipboard.writeText(link);
    setNotice({
      tone: "success",
      text: "Enlace copiado para compartir."
    });
  }

  return (
    <main className="menu-shell" style={accentStyle}>
      <section className="menu-topbar">
        <img className="menu-topbar-logo" src={botanaBrand.assets.mark} alt="Botana" />
        <div className="menu-topbar-actions">
          <button
            className="menu-service-button"
            onClick={() => void handleWaiterRequest("call_waiter")}
            disabled={!sessionReady}
          >
            <span className="menu-service-button-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" role="presentation" focusable="false">
                <path d="M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm-6.5 17a6.5 6.5 0 0 1 13 0H16a4 4 0 0 0-8 0H5.5Zm11.8-9.2 1.5-1.5 3.2 3.2-3.2 3.2-1.5-1.5 1-1h-3.3v-2.2h3.3l-1-1.2Z" />
              </svg>
            </span>
            <span>{pendingAction === "call_waiter" ? "Llamando..." : "LLAMAR MESERO"}</span>
          </button>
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
      </section>

      <div className="menu-screenreader-notice" aria-live="polite">
        {notice.text || (sessionReady ? `Mesa ${table.label} lista para pedir` : "Preparando sesión...")}
      </div>

      <section className="stories stories-wide">
        {displayCategories.map((category) => (
          <button
            key={category.id}
            className={getCategoryButtonClassName(category.id)}
            onClick={() => setActiveCategory(category.id)}
          >
            <span>{category.displayName}</span>
          </button>
        ))}
      </section>

      <section className="menu-layout">
        <div className="feed feed-menu">
          {visibleItems.map((item) => {
              const activeMediaIndex = getActiveMediaIndex(item.id, item.displayMedia.length);
              const primaryMedia = item.displayMedia[activeMediaIndex];
              const isLiked = likedItemIds.includes(item.id);

              return (
                <article
                  key={item.id}
                  className="post post-menu post-menu-clickable"
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedItemId(item.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedItemId(item.id);
                    }
                  }}
                >
                  <div className="post-media">
                    <div className="media-carousel" aria-label={`${item.displayName} media`}>
                      <div
                        className="media-frame media-frame-main"
                        onTouchStart={(event) =>
                          handleMediaTouchStart(item.id, event.changedTouches[0]?.clientX ?? 0)
                        }
                        onTouchEnd={(event) =>
                          handleMediaTouchEnd(
                            item.id,
                            event.changedTouches[0]?.clientX ?? 0,
                            item.displayMedia.length
                          )
                        }
                      >
                        {renderMediaAsset(primaryMedia, item.displayName, "eager")}
                        {item.displayMedia.length > 1 ? (
                          <>
                            <button
                              className="media-carousel-control media-carousel-control-prev"
                              type="button"
                              aria-label={`Ver media anterior de ${item.displayName}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                setActiveMedia(item.id, activeMediaIndex - 1, item.displayMedia.length);
                              }}
                            >
                              ‹
                            </button>
                            <button
                              className="media-carousel-control media-carousel-control-next"
                              type="button"
                              aria-label={`Ver media siguiente de ${item.displayName}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                setActiveMedia(item.id, activeMediaIndex + 1, item.displayMedia.length);
                              }}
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
                  </div>
                  <div className="post-body">
                    <div className="post-head">
                      <h2>{item.displayName}</h2>
                      <div className="post-price-stack">
                        {item.displayPrice !== item.displayListPrice ? (
                          <span className="post-price-list">${item.displayListPrice.toFixed(2)}</span>
                        ) : null}
                        <strong>${item.displayPrice.toFixed(2)}</strong>
                      </div>
                    </div>
                    <p className="post-subtitle">{item.displayDescription}</p>
                    <div className="post-summary-row">
                      <div className="post-inline-actions">
                        <button
                          type="button"
                          className={isLiked ? "post-icon-button is-liked" : "post-icon-button"}
                          aria-label={`Dar like a ${item.displayName}`}
                          aria-pressed={isLiked}
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleLike(item.id);
                          }}
                        >
                          <span aria-hidden="true">
                            <svg viewBox="0 0 24 24" role="presentation" focusable="false">
                              <path d="M12 20.2 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.2l.3-.4a4.8 4.8 0 0 1 6.8 6.8L12 20.2Z" />
                            </svg>
                          </span>
                          <small>{item.displayLikes}</small>
                        </button>
                        <button
                          type="button"
                          className="post-icon-button"
                          aria-label={`Compartir ${item.displayName}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleShare(item.id, item.displayName);
                          }}
                        >
                          <span aria-hidden="true">
                            <svg viewBox="0 0 24 24" role="presentation" focusable="false">
                              <path d="M14 3a1 1 0 0 1 1 1v5.1a1 1 0 1 1-2 0V6.4l-6.3 6.3a1 1 0 0 1-1.4-1.4L11.6 5H8.9a1 1 0 1 1 0-2H14Zm-9 8.5a2.5 2.5 0 0 1 2.5-2.5h1.8a1 1 0 1 1 0 2H7.5a.5.5 0 0 0-.5.5v6a.5.5 0 0 0 .5.5h9a.5.5 0 0 0 .5-.5v-1.8a1 1 0 1 1 2 0v1.8a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 17.5v-6Z" />
                            </svg>
                          </span>
                        </button>
                      </div>
                      <span className="post-summary-chip">{item.displayCalories ?? 0} cal</span>
                    </div>
                  </div>
                </article>
              );
            })}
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

      {selectedItem ? (
        <div className="menu-modal-backdrop" role="presentation" onClick={() => setSelectedItemId(null)}>
          <section
            className="menu-modal menu-item-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="item-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="menu-modal-head">
              <div>
                <p className="eyebrow">Detalle del plato</p>
                <h2 id="item-modal-title">{selectedItem.displayName}</h2>
                <p className="menu-modal-subtitle">{selectedItem.displayLongDescription}</p>
              </div>
              <button className="ghost small" onClick={() => setSelectedItemId(null)}>
                Cerrar
              </button>
            </div>

            <div className="menu-item-modal-media">
              <div
                className="media-frame media-frame-main"
                onTouchStart={(event) =>
                  handleMediaTouchStart(selectedItem.id, event.changedTouches[0]?.clientX ?? 0)
                }
                onTouchEnd={(event) =>
                  handleMediaTouchEnd(
                    selectedItem.id,
                    event.changedTouches[0]?.clientX ?? 0,
                    selectedItem.displayMedia.length
                  )
                }
              >
                {renderMediaAsset(
                  selectedItem.displayMedia[
                    getActiveMediaIndex(selectedItem.id, selectedItem.displayMedia.length)
                  ],
                  selectedItem.displayName,
                  "eager"
                )}
                {selectedItem.displayMedia.length > 1 ? (
                  <>
                    <button
                      className="media-carousel-control media-carousel-control-prev"
                      type="button"
                      aria-label={`Ver media anterior de ${selectedItem.displayName}`}
                      onClick={() =>
                        setActiveMedia(
                          selectedItem.id,
                          getActiveMediaIndex(selectedItem.id, selectedItem.displayMedia.length) - 1,
                          selectedItem.displayMedia.length
                        )
                      }
                    >
                      ‹
                    </button>
                    <button
                      className="media-carousel-control media-carousel-control-next"
                      type="button"
                      aria-label={`Ver media siguiente de ${selectedItem.displayName}`}
                      onClick={() =>
                        setActiveMedia(
                          selectedItem.id,
                          getActiveMediaIndex(selectedItem.id, selectedItem.displayMedia.length) + 1,
                          selectedItem.displayMedia.length
                        )
                      }
                    >
                      ›
                    </button>
                    <div className="media-carousel-counter">
                      {getActiveMediaIndex(selectedItem.id, selectedItem.displayMedia.length) + 1}/
                      {selectedItem.displayMedia.length}
                    </div>
                  </>
                ) : null}
              </div>
            </div>

            <div className="menu-item-modal-summary">
              <div className="post-price-stack">
                {selectedItem.displayPrice !== selectedItem.displayListPrice ? (
                  <span className="post-price-list">${selectedItem.displayListPrice.toFixed(2)}</span>
                ) : null}
                <strong>${selectedItem.displayPrice.toFixed(2)}</strong>
              </div>
              <span className="post-summary-chip">{selectedItem.displayCalories ?? 0} kcal</span>
              <span className="post-summary-chip">ETA {selectedItem.displayEtaMinutes} min</span>
            </div>

            <div className="menu-item-detail-grid">
              <div>
                <strong>Ingredientes</strong>
                <p>
                  {selectedItem.displayIngredients.length
                    ? selectedItem.displayIngredients.join(" · ")
                    : "No especificados"}
                </p>
              </div>
              <div>
                <strong>Alérgenos</strong>
                <p>
                  {selectedItem.displayAllergens.length
                    ? selectedItem.displayAllergens.join(" · ")
                    : "No especificados"}
                </p>
              </div>
            </div>

            <div className="menu-item-modal-actions">
              <button
                className="primary"
                onClick={() => void handleAddItem(selectedItem.id)}
                disabled={pendingItemId === selectedItem.id}
              >
                {pendingItemId === selectedItem.id ? "Agregando..." : "Agregar al carrito"}
              </button>
              <button className="ghost" onClick={() => void handleShare(selectedItem.id, selectedItem.displayName)}>
                Compartir
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
