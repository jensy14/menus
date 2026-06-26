"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type TouchEvent } from "react";
import { botanaBrand, getBotanaCategoryVisual, getBotanaItemVisual, getVenueBrand } from "@menus/shared";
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
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedItemQuantity, setSelectedItemQuantity] = useState(1);
  const [selectedItemNote, setSelectedItemNote] = useState("");
  const [lightboxScale, setLightboxScale] = useState(1);
  const [lightboxMedia, setLightboxMedia] = useState<{ type: string; src: string; alt: string } | null>(null);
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
  const pinchStartDistance = useRef<number | null>(null);
  const pinchStartScale = useRef(1);
  const noteSaveTimers = useRef<Record<string, number>>({});
  const cartRef = useRef<CartLine[]>([]);
  const venueBrand = getVenueBrand(venue.id);
  const isBotanaDemo = venue.id === botanaBrand.venueId;
  const restaurantAccent = initialMenu.venue?.baseColor ?? venue.baseColor ?? venueBrand.accent;
  const backHref = venue.parentId ? `/restaurantes?parentId=${encodeURIComponent(venue.parentId)}` : "/restaurantes";
  const backLabel = venue.parentId ? "Volver al food park" : "Volver a restaurantes";
  const backHint = venue.parentId ? "Ver los restaurantes de este food park" : "Ver todos los restaurantes";
  const accentStyle = { ["--restaurant-accent" as string]: restaurantAccent } as CSSProperties;
  const sessionStorageKey = `menus-session:${code}`;
  const rawTableLabel = table.label?.trim() || "";
  const normalizedTableLabel = rawTableLabel.replace(/^mesa\s*/i, "").trim() || rawTableLabel;
  const tableBadgeText = normalizedTableLabel ? `#${normalizedTableLabel}` : "";
  const tableSessionText = normalizedTableLabel ? `Mesa ${normalizedTableLabel}` : rawTableLabel || "Mesa";
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const showHighlightSections = activeCategory === "all" && normalizedSearchQuery.length === 0;

  const displayCategories = [
    {
      id: "all",
      displayName: "TODAS"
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
    const visualMedia = Array.isArray(visual?.media) ? visual.media : [];
    const visualPresentation = visual && visualMedia.length > 0 ? visual : null;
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
      displayIngredients: visualPresentation ? visualPresentation.ingredients ?? item.ingredients ?? [] : item.ingredients ?? [],
      displayAllergens: visualPresentation ? visualPresentation.allergens ?? item.allergens ?? [] : item.allergens ?? [],
      displayCalories: visualPresentation ? visualPresentation.calories ?? item.calories : item.calories,
      displayOfferLabel: visualPresentation ? visualPresentation.offerLabel ?? item.offerLabel : item.offerLabel,
      displayFeatured: visualPresentation ? visualPresentation.featured ?? item.featured : item.featured,
      displayPrice,
      displayListPrice,
      displayLikes: likesByItem[item.id] ?? item.likes,
      displayEtaMinutes: visualPresentation ? visualPresentation.etaMinutes ?? item.etaMinutes : item.etaMinutes,
      displayMedia: visualPresentation ? visualPresentation.media ?? item.media ?? [] : item.media ?? [],
      displayBadge:
        (visualPresentation ? visualPresentation.badge : null) ??
        item.offerLabel ??
        ((Array.isArray(item.media) && item.media.length > 1) ? "Carrusel" : item.media?.[0]?.type ?? "image")
    };
  });

  function getSearchableText(item: (typeof displayItems)[number]) {
    return [
      item.displayName,
      item.displayDescription,
      item.displayLongDescription,
      Array.isArray(item.displayIngredients) ? item.displayIngredients.join(" ") : "",
      Array.isArray(item.displayAllergens) ? item.displayAllergens.join(" ") : "",
      item.displayBadge
    ]
      .join(" ")
      .toLowerCase();
  }

  const visibleItems = displayItems.filter((item) => {
    const categoryMatch = activeCategory === "all" ? true : item.categoryId === activeCategory;
    const searchMatch = normalizedSearchQuery ? getSearchableText(item).includes(normalizedSearchQuery) : true;

    return categoryMatch && searchMatch;
  });

  const mostOrderedItems = [...displayItems]
    .filter((item) => (normalizedSearchQuery ? getSearchableText(item).includes(normalizedSearchQuery) : true))
    .sort((left, right) => {
      if (right.ordersCount !== left.ordersCount) {
        return right.ordersCount - left.ordersCount;
      }

      if (right.displayLikes !== left.displayLikes) {
        return right.displayLikes - left.displayLikes;
      }

      return left.displayName.localeCompare(right.displayName);
    })
    .slice(0, 8);

  const mostLikedItems = [...displayItems]
    .filter((item) => (normalizedSearchQuery ? getSearchableText(item).includes(normalizedSearchQuery) : true))
    .sort((left, right) => {
      if (right.displayLikes !== left.displayLikes) {
        return right.displayLikes - left.displayLikes;
      }

      if (right.ordersCount !== left.ordersCount) {
        return right.ordersCount - left.ordersCount;
      }

      return left.displayName.localeCompare(right.displayName);
    })
    .slice(0, 8);

  const displayItemById = new Map(displayItems.map((item) => [item.id, item] as const));
  const selectedItem = selectedItemId ? displayItemById.get(selectedItemId) ?? null : null;

  function getCategoryButtonClassName(categoryId: string) {
    const compact = categoryId === "all";
    const active = activeCategory === categoryId;

    return ["story", compact ? "story-compact" : "", active ? "story-active" : ""].filter(Boolean).join(" ");
  }

  async function createFreshSession(showReadyNotice = false) {
    const response = await createGuestSession(code);
    window.localStorage.setItem(sessionStorageKey, response.sessionId);
    setSessionId(response.sessionId);
    setSessionReady(true);
    if (showReadyNotice) {
      setNotice({
        tone: "success",
        text: `${tableSessionText} lista para pedir.`
      });
    }
    return response.sessionId;
  }

  async function ensureValidSession(currentSessionId: string | null, reason: string) {
    if (currentSessionId) {
      return currentSessionId;
    }

    setNotice({
      tone: "info",
      text: reason
    });

    return createFreshSession();
  }

  async function recoverSessionAfterFailure(error: unknown, fallbackMessage: string) {
    const message = error instanceof Error ? error.message : fallbackMessage;
    if (!/session not found/i.test(message)) {
      throw error;
    }

    window.localStorage.removeItem(sessionStorageKey);
    setSessionId(null);
    setCart([]);
    setNotice({
      tone: "info",
      text: "Reiniciando tu sesión de mesa..."
    });
    return createFreshSession();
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

  function renderMediaDots(totalMedia: number, activeIndex: number) {
    if (totalMedia <= 1) {
      return null;
    }

    return (
      <div className="media-carousel-dots" aria-hidden="true">
        {Array.from({ length: totalMedia }, (_, index) => (
          <span
            key={index}
            className={index === activeIndex ? "media-carousel-dot media-carousel-dot-active" : "media-carousel-dot"}
          />
        ))}
      </div>
    );
  }

  function renderMediaCarousel(args: {
    itemId: string;
    itemName: string;
    media?: Array<{ type: string; src: string; alt: string }>;
    loading: "eager" | "lazy";
    stopPropagation?: boolean;
    overlay?: ReactNode;
    onMediaClick?: (media: { type: string; src: string; alt: string } | undefined) => void;
  }) {
    const { itemId, itemName, media, loading, stopPropagation = false, overlay, onMediaClick } = args;
    const safeMedia = Array.isArray(media) ? media : [];
    const activeIndex = getActiveMediaIndex(itemId, safeMedia.length);
    const activeMedia = safeMedia[activeIndex];

    return (
      <div className="media-carousel" aria-label={`${itemName} media`}>
        <div
          className="media-frame media-frame-main"
          onTouchStart={(event) => handleMediaTouchStart(itemId, event.changedTouches[0]?.clientX ?? 0)}
          onTouchEnd={(event) =>
            handleMediaTouchEnd(itemId, event.changedTouches[0]?.clientX ?? 0, safeMedia.length)
          }
        >
          <div
            className="media-carousel-track"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {safeMedia.length > 0
              ? safeMedia.map((entry, index) => (
                  <div key={`${itemId}-${index}`} className="media-carousel-slide">
                    {renderMediaAsset(entry, itemName, loading)}
                  </div>
                ))
              : (
                  <div className="media-carousel-slide">
                    {renderMediaAsset(undefined, itemName, loading)}
                  </div>
                )}
          </div>
          {onMediaClick && activeMedia?.type !== "video" ? (
            <button
              className="media-carousel-zoom-hit"
              type="button"
              aria-label={`Ampliar imagen de ${itemName}`}
              onClick={(event) => {
                if (stopPropagation) {
                  event.stopPropagation();
                }
                onMediaClick(activeMedia);
              }}
            />
          ) : null}
          {overlay ? <div className="media-carousel-overlay">{overlay}</div> : null}
          {safeMedia.length > 1 ? (
            <>
              <button
                className="media-carousel-control media-carousel-control-prev"
                type="button"
                aria-label={`Ver media anterior de ${itemName}`}
                onClick={(event) => {
                  if (stopPropagation) {
                    event.stopPropagation();
                  }
                  setActiveMedia(itemId, activeIndex - 1, safeMedia.length);
                }}
              >
                ‹
              </button>
              <button
                className="media-carousel-control media-carousel-control-next"
                type="button"
                aria-label={`Ver media siguiente de ${itemName}`}
                onClick={(event) => {
                  if (stopPropagation) {
                    event.stopPropagation();
                  }
                  setActiveMedia(itemId, activeIndex + 1, safeMedia.length);
                }}
              >
                ›
              </button>
              {renderMediaDots(safeMedia.length, activeIndex)}
            </>
          ) : null}
        </div>
      </div>
    );
  }

  function renderHighlightCarousel(
    title: string,
    subtitle: string,
    items: typeof displayItems,
    metricLabel: (item: (typeof displayItems)[number]) => string,
    tone: "orders" | "likes"
  ) {
    return (
      <section className="menu-highlight-section">
        <div className="menu-highlight-head">
          <div>
            <p className="eyebrow">{title}</p>
            <p className="menu-highlight-subtitle">{subtitle}</p>
          </div>
        </div>
        <div className={tone === "orders" ? "menu-highlight-track menu-highlight-track-orders" : "menu-highlight-track menu-highlight-track-likes"}>
          {items.length > 0 ? (
            items.map((item, index) => {
              const previewMedia = Array.isArray(item.displayMedia) ? item.displayMedia[0] : undefined;

              return (
                <button
                  key={`${tone}-${item.id}`}
                  type="button"
                  className="menu-highlight-card"
                  onClick={() => setSelectedItemId(item.id)}
                  aria-label={`Abrir detalle de ${item.displayName}`}
                >
                  <div className="menu-highlight-media">
                    {previewMedia ? renderMediaAsset(previewMedia, item.displayName, "lazy") : renderMediaAsset(undefined, item.displayName, "lazy")}
                    <span className="menu-highlight-rank">#{index + 1}</span>
                  </div>
                  <div className="menu-highlight-copy">
                    <strong>{item.displayName}</strong>
                    <span>{metricLabel(item)}</span>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="menu-highlight-empty">No hay platos para mostrar.</div>
          )}
        </div>
      </section>
    );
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
    const stored = window.localStorage.getItem(sessionStorageKey);

    if (stored) {
      setSessionId(stored);
      setSessionReady(true);
      return;
    }

    let cancelled = false;

    createFreshSession(true)
      .then((response) => {
        if (cancelled) {
          return;
        }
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
  }, [code, sessionStorageKey, table.label]);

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
      .catch(async (error) => {
        if (cancelled) {
          return;
        }

        try {
          const nextSessionId = await recoverSessionAfterFailure(error, "No se pudo cargar el carrito");
          if (cancelled) {
            return;
          }
          const response = await getCart(nextSessionId);
          if (!cancelled) {
            setCart(mapCartItems(response.items));
          }
        } catch {
          if (!cancelled) {
            setCart([]);
          }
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
    if (!selectedItemId) {
      setSelectedItemQuantity(1);
      setSelectedItemNote("");
      setLightboxMedia(null);
      setLightboxScale(1);
      return;
    }

    setSelectedItemQuantity(1);
    setSelectedItemNote("");
  }, [selectedItemId]);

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

  async function handleAddItem(itemId: string, quantity = 1, notes?: string) {
    setPendingItemId(itemId);
    try {
      let activeSessionId = await ensureValidSession(sessionId, "Preparando tu sesión...");
      let response: CartResponse;

      try {
        response = await addCartItem(activeSessionId, itemId, quantity, notes?.trim() ? notes.trim() : null);
      } catch (error) {
        activeSessionId = await recoverSessionAfterFailure(error, "No se pudo agregar el plato");
        response = await addCartItem(activeSessionId, itemId, quantity, notes?.trim() ? notes.trim() : null);
      }

      setCart(mapCartItems(response.items));
      setSelectedItemId(null);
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

  function openMediaLightbox(media: { type: string; src: string; alt: string } | undefined) {
    if (!media || media.type === "video") {
      return;
    }

    setLightboxMedia(media);
    setLightboxScale(1);
  }

  function getPinchDistance(touches: { clientX: number; clientY: number }[]) {
    if (touches.length < 2) {
      return 0;
    }

    const [first, second] = touches;
    return Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY);
  }

  function handleLightboxTouchStart(touches: TouchEvent<HTMLDivElement>["touches"]) {
    if (touches.length < 2) {
      pinchStartDistance.current = null;
      pinchStartScale.current = lightboxScale;
      return;
    }

    pinchStartDistance.current = getPinchDistance([
      { clientX: touches[0].clientX, clientY: touches[0].clientY },
      { clientX: touches[1].clientX, clientY: touches[1].clientY }
    ]);
    pinchStartScale.current = lightboxScale;
  }

  function handleLightboxTouchMove(event: TouchEvent<HTMLDivElement>) {
    if (event.touches.length < 2 || pinchStartDistance.current == null) {
      return;
    }

    event.preventDefault();
    const nextDistance = getPinchDistance([
      { clientX: event.touches[0].clientX, clientY: event.touches[0].clientY },
      { clientX: event.touches[1].clientX, clientY: event.touches[1].clientY }
    ]);

    if (!nextDistance) {
      return;
    }

    const ratio = nextDistance / pinchStartDistance.current;
    const nextScale = Math.min(3, Math.max(1, pinchStartScale.current * ratio));
    setLightboxScale(nextScale);
  }

  function handleLightboxTouchEnd(touches: TouchEvent<HTMLDivElement>["touches"]) {
    if (touches.length >= 2) {
      pinchStartDistance.current = getPinchDistance([
        { clientX: touches[0].clientX, clientY: touches[0].clientY },
        { clientX: touches[1].clientX, clientY: touches[1].clientY }
      ]);
      pinchStartScale.current = lightboxScale;
      return;
    }

    pinchStartDistance.current = null;
    pinchStartScale.current = lightboxScale;
  }

  return (
    <main className="menu-shell" style={accentStyle}>
      <header className="menu-topbar">
        <div className="menu-topbar-brand">
          <img className="menu-topbar-logo" src={venueBrand.mark} alt={venueBrand.name} />
        </div>
        <div className="menu-topbar-panel">
          <div className="menu-topbar-table-row">
            <div className="menu-topbar-table" aria-label={tableBadgeText ? `${venue.name} - ${tableBadgeText}` : venue.name}>
              <span className="menu-topbar-table-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" role="presentation" focusable="false">
                  <path d="M7 4h10a2 2 0 0 1 2 2v2H5V6a2 2 0 0 1 2-2Zm-2 6h14v2h-2v7h-2v-5H9v5H7v-7H5v-2Zm3-1V8h6v1H8Z" />
                </svg>
              </span>
              <span className="menu-topbar-table-text">
                <strong>{venue.name}</strong>
                {tableBadgeText ? <small>- {tableBadgeText}</small> : null}
              </span>
            </div>
            <Link className="menu-back-button" href={backHref} aria-label={backLabel} title={backHint}>
              <span className="menu-back-button-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" role="presentation" focusable="false">
                  <path d="M10 5 4 12l6 7 1.5-1.3L8.7 13H20v-2H8.7l2.8-2.7L10 5Z" />
                </svg>
              </span>
            </Link>
          </div>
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
        </div>
      </header>

      <div className="menu-screenreader-notice" aria-live="polite">
        {notice.text || (sessionReady ? `${tableSessionText} lista para pedir` : "Preparando sesión...")}
      </div>

      {notice.text ? (
        <div
          className={
            notice.tone === "success"
              ? "notice notice-success"
              : notice.tone === "error"
                ? "notice notice-error"
                : "notice notice-info"
          }
        >
          {notice.text}
        </div>
      ) : null}

      {showHighlightSections ? (
        <>
          {renderHighlightCarousel(
            "Más pedidos",
            "Los platos que más salen primero.",
            mostOrderedItems,
            (item) => `${item.ordersCount} pedidos`,
            "orders"
          )}

          {renderHighlightCarousel(
            "Más likes",
            "Lo más guardado y recomendado por tus clientes.",
            mostLikedItems,
            (item) => `${item.displayLikes} likes`,
            "likes"
          )}
        </>
      ) : null}

      <div className="menu-filters-sticky">
        <section className="menu-filter-shell">
          <label className="menu-filter-field">
            <span>Filtrar platos</span>
            <input
              className="menu-search-input"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Busca por nombre, ingrediente o descripción"
            />
          </label>
        </section>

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
      </div>

      <section className="menu-layout">
        <div className="feed feed-menu">
          {visibleItems.map((item) => {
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
                    {renderMediaCarousel({
                      itemId: item.id,
                      itemName: item.displayName,
                      media: item.displayMedia,
                      loading: "eager",
                      stopPropagation: true
                    })}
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

      {visibleItems.length === 0 ? (
        <section className="menu-empty-state">
          <p className="eyebrow">Sin resultados</p>
          <h2>No encontramos platos con ese filtro.</h2>
          <p>Prueba otro término o cambia de categoría para ver más opciones.</p>
        </section>
      ) : null}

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
            <div className="menu-item-modal-media">
              <button
                className="menu-item-modal-close"
                type="button"
                aria-label="Cerrar detalle"
                onClick={() => setSelectedItemId(null)}
              >
                ×
              </button>
              {renderMediaCarousel({
                itemId: selectedItem.id,
                itemName: selectedItem.displayName,
                media: Array.isArray(selectedItem.displayMedia) ? selectedItem.displayMedia : [],
                loading: "eager",
                onMediaClick: openMediaLightbox,
                overlay: (
                  <div className="menu-item-modal-media-summary">
                    <div className="menu-item-modal-meta-badges">
                      <span className="post-summary-chip">{selectedItem.displayCalories ?? 0} cal</span>
                      <span className="post-summary-chip">{selectedItem.displayLikes} likes</span>
                    </div>
                    <div className="menu-item-modal-price-badge">
                      {selectedItem.displayPrice !== selectedItem.displayListPrice ? (
                        <span className="menu-item-modal-list-price">${selectedItem.displayListPrice.toFixed(2)}</span>
                      ) : null}
                      <strong>${selectedItem.displayPrice.toFixed(2)}</strong>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="menu-item-modal-body">
              <div className="menu-item-modal-copy">
                <h2 id="item-modal-title">{selectedItem.displayName}</h2>
                <p className="menu-modal-subtitle">
                  {selectedItem.displayDescription || selectedItem.displayLongDescription || "Sin descripción"}
                </p>
              </div>

              {selectedItem.displayLongDescription ? (
                <div className="menu-item-modal-section">
                  <strong>Descripción</strong>
                  <p>{selectedItem.displayLongDescription}</p>
                </div>
              ) : null}

              <div className="menu-item-modal-section">
                <strong>Alérgenos</strong>
                <p>
                  {Array.isArray(selectedItem.displayAllergens) && selectedItem.displayAllergens.length
                    ? selectedItem.displayAllergens.join(" · ")
                    : "No especificados"}
                </p>
              </div>

              <label className="menu-item-modal-section menu-item-modal-note">
                <strong>Nota para cocina</strong>
                <textarea
                  className="menu-item-modal-textarea"
                  value={selectedItemNote}
                  onChange={(event) => setSelectedItemNote(event.target.value)}
                  placeholder="Ejemplo: Sin cebolla ni mayonesa"
                  rows={3}
                />
              </label>
            </div>

            <div className="menu-item-modal-footer">
              <label className="menu-item-modal-qty">
                <span>Cantidad</span>
                <select
                  className="admin-select"
                  value={selectedItemQuantity}
                  onChange={(event) => setSelectedItemQuantity(Number(event.target.value))}
                >
                  {Array.from({ length: 10 }, (_, index) => index + 1).map((quantity) => (
                    <option key={quantity} value={quantity}>
                      {quantity}
                    </option>
                  ))}
                </select>
              </label>

              <button
                className="menu-item-modal-submit"
                onClick={() => void handleAddItem(selectedItem.id, selectedItemQuantity, selectedItemNote)}
                disabled={pendingItemId === selectedItem.id}
              >
                {pendingItemId === selectedItem.id
                  ? "Agregando..."
                  : `Agregar ${selectedItemQuantity} al carrito`}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {lightboxMedia ? (
        <div className="menu-media-lightbox" role="presentation" onClick={() => setLightboxMedia(null)}>
          <section
            className="menu-media-lightbox-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Imagen ampliada del plato"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="menu-media-lightbox-head">
              <p className="menu-media-lightbox-hint">Usa dos dedos para zoom</p>
              <button type="button" className="menu-media-lightbox-close" onClick={() => setLightboxMedia(null)}>
                ×
              </button>
            </div>
            <div
              className="menu-media-lightbox-body"
              onTouchStart={(event) => handleLightboxTouchStart(event.touches)}
              onTouchMove={handleLightboxTouchMove}
              onTouchEnd={(event) => handleLightboxTouchEnd(event.touches)}
            >
              <div className="menu-media-lightbox-zoom-wrap">
                <img
                  src={lightboxMedia.src}
                  alt={lightboxMedia.alt || selectedItem?.displayName || "Imagen del plato"}
                  style={{ transform: `scale(${lightboxScale})` }}
                />
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
