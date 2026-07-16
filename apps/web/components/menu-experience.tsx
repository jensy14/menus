"use client";



import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  addCartItem,
  getCart,
  getVenueMenu,
  likeMenuItem,
  requestWaiter,
  submitOrder,
  getCustomerOrders,
  type CustomerOrder,
  type CartItemResponse,
  type QrLookupResponse,
  type VenueMenuResponse
} from "../lib/api";

type MenuExperienceProps = {
  code: string;
  venue: QrLookupResponse["venue"];
  table: QrLookupResponse["table"];
  initialMenu: VenueMenuResponse;
  sessionId: string;
  participantId: string;
  participantName: string;
};

function getVenueLogo(venueName: string) {
  const slug = venueName.toLowerCase().trim()
    .replace(/[áäâà]/g, "a")
    .replace(/[éëêè]/g, "e")
    .replace(/[íïîì]/g, "i")
    .replace(/[óöôò]/g, "o")
    .replace(/[úüûù]/g, "u")
    .replace(/[ñ]/g, "n")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  
  if (slug.includes("botana")) {
    return "/botana/logo.webp";
  }
  return null;
}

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


type MenuItemType = VenueMenuResponse["items"][number] & {
  displayName: string;
  displayDescription: string;
  displayPrice: number;
  displayLikes: number;
  displayEtaMinutes: number;
  displayMedia: VenueMenuResponse["items"][number]["media"];
  displayBadge: string;
};

type MenuCardProps = {
  item: MenuItemType;
  pendingItemId: string | null;
  handleAddItem: (id: string) => void;
  handleLike: (id: string) => void;
  setLightboxMedia: (media: {
    mediaList: Array<{ src: string; alt?: string | null; type?: string | null }>;
    activeIndex: number;
    title: string;
  } | null) => void;
  id?: string;
};

function CardVideo({
  src,
  isActive,
  isMuted,
  onEnded
}: {
  src: string;
  isActive: boolean;
  isMuted: boolean;
  onEnded: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isActive) {
      video.currentTime = 0;
      video.play().catch((err) => console.log("Auto-play blocked or paused:", err));
    } else {
      video.pause();
    }
  }, [isActive, src]);

  // Si cambia el estado de silencio (isMuted), aplicarlo al tag nativamente
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.muted = isMuted;
    }
  }, [isMuted]);

  return (
    <video
      ref={videoRef}
      src={src}
      playsInline
      muted={isMuted}
      onEnded={onEnded}
      style={{ width: "100%", height: "100%", objectFit: "cover" }}
    />
  );
}

function MenuCard({
  item,
  pendingItemId,
  handleAddItem,
  handleLike,
  setLightboxMedia,
  id
}: MenuCardProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const carouselRef = useRef<HTMLDivElement>(null);
  const currentSlideRef = useRef(currentSlide);

  // Reordenar los elementos multimedia: Videos primero, imágenes después
  const sortedMedia = useMemo(() => {
    return [...item.displayMedia].sort((a, b) => {
      const aVal = a.type === "video" ? 0 : 1;
      const bVal = b.type === "video" ? 0 : 1;
      return aVal - bVal;
    });
  }, [item.displayMedia]);

  useEffect(() => {
    currentSlideRef.current = currentSlide;
  }, [currentSlide]);

  // Manejar el auto-play de imágenes y pausa durante videos
  useEffect(() => {
    const totalSlides = sortedMedia.length;
    if (totalSlides <= 1) return;

    const activeMedia = sortedMedia[currentSlide];
    const isVideo = activeMedia?.type === "video";

    // Si es un video, pausamos el timer de auto-desplazamiento.
    // El video llamará a onEnded cuando finalice su reproducción.
    if (isVideo) {
      return;
    }

    const interval = setInterval(() => {
      const nextSlide = (currentSlideRef.current + 1) % totalSlides;
      slideTo(nextSlide);
    }, 4500);

    return () => clearInterval(interval);
  }, [sortedMedia, currentSlide]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    const scrollLeft = container.scrollLeft;
    const width = container.clientWidth;
    if (width > 0) {
      const activeIdx = Math.round(scrollLeft / width);
      setCurrentSlide(activeIdx);
    }
  };

  const slideTo = (index: number) => {
    const container = carouselRef.current;
    if (container) {
      const width = container.clientWidth;
      container.scrollTo({
        left: index * width,
        behavior: "smooth"
      });
      setCurrentSlide(index);
    }
  };

  const handleArrowClick = (e: React.MouseEvent, direction: "prev" | "next") => {
    e.stopPropagation();
    const totalSlides = sortedMedia.length;
    let nextSlide = currentSlide;
    if (direction === "prev") {
      nextSlide = (currentSlide - 1 + totalSlides) % totalSlides;
    } else {
      nextSlide = (currentSlide + 1) % totalSlides;
    }
    slideTo(nextSlide);
  };

  const handleVideoEnded = () => {
    const totalSlides = sortedMedia.length;
    if (totalSlides > 1) {
      const nextSlide = (currentSlide + 1) % totalSlides;
      slideTo(nextSlide);
    }
  };

  return (
    <article className="menu-card-v">
      {/* Imagen con overlays */}
      <div className="menu-card-v-img">
        <div className="menu-card-v-carousel-wrap">
          <div
            className="menu-card-v-carousel"
            ref={carouselRef}
            onScroll={handleScroll}
          >
            {sortedMedia.length > 0 ? (
              sortedMedia.map((media, idx) => (
                <div
                  key={idx}
                  className="menu-card-v-carousel-slide"
                  onClick={() => {
                    setLightboxMedia({
                      mediaList: sortedMedia,
                      activeIndex: idx,
                      title: item.displayName
                    });
                  }}
                >
                  {media.type === "video" ? (
                    <CardVideo
                      src={media.src}
                      isActive={idx === currentSlide}
                      isMuted={isMuted}
                      onEnded={handleVideoEnded}
                    />
                  ) : (
                    <img
                      src={media.src}
                      alt={media.alt ?? `${item.displayName} - ${idx + 1}`}
                      loading="lazy"
                    />
                  )}
                </div>
              ))
            ) : (
              <div
                className="menu-card-v-carousel-slide"
                onClick={() => {
                  setLightboxMedia({
                    mediaList: [{ src: "/botana/empanadas-pollo.webp", alt: item.displayName }],
                    activeIndex: 0,
                    title: item.displayName
                  });
                }}
              >
                <img
                  src="/botana/empanadas-pollo.webp"
                  alt={item.displayName}
                  loading="lazy"
                />
              </div>
            )}
          </div>

          {/* Flechas del carrusel para desktop */}
          {sortedMedia.length > 1 && (
            <>
              <button
                className="menu-card-v-carousel-arrow menu-card-v-carousel-arrow-left"
                onClick={(e) => handleArrowClick(e, "prev")}
                aria-label="Imagen anterior"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6"/>
                </svg>
              </button>
              <button
                className="menu-card-v-carousel-arrow menu-card-v-carousel-arrow-right"
                onClick={(e) => handleArrowClick(e, "next")}
                aria-label="Siguiente imagen"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </button>
            </>
          )}

          {/* Dots del carrusel */}
          {sortedMedia.length > 1 && (
            <div className="menu-card-v-carousel-dots">
              {sortedMedia.map((_, idx) => (
                <span
                  key={idx}
                  className={`menu-card-v-carousel-dot ${
                    idx === currentSlide ? "menu-card-v-carousel-dot-active" : ""
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Botón flotante para silenciar/activar sonido del video */}
        {sortedMedia[currentSlide]?.type === "video" && (
          <button
            className="menu-card-v-audio-toggle"
            onClick={(e) => {
              e.stopPropagation();
              setIsMuted((prev) => !prev);
            }}
            aria-label={isMuted ? "Activar sonido" : "Silenciar"}
          >
            {isMuted ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                <line x1="23" y1="9" x2="17" y2="15"/>
                <line x1="17" y1="9" x2="23" y2="15"/>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>
              </svg>
            )}
          </button>
        )}

        {/* Badge top-left */}
        {item.featured ? (
          <span className="menu-card-v-badge menu-card-v-badge-featured">⭐ Recomendado</span>
        ) : item.offerLabel ? (
          <span className="menu-card-v-badge menu-card-v-badge-offer">🏷️ {item.offerLabel}</span>
        ) : item.displayLikes > 5 ? (
          <span className="menu-card-v-badge menu-card-v-badge-hot">🔥 Popular</span>
        ) : null}

        {/* Like overlay bottom-left */}
        {item.displayLikes > 0 && (
          <button
            className="menu-card-v-like"
            onClick={(e) => {
              e.stopPropagation();
              handleLike(item.id);
            }}
            aria-label="Me gusta"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
            </svg>
            <span>{item.displayLikes}</span>
          </button>
        )}

        {/* Botón Agregar bottom-right */}
        <button
          id={id}
          className="menu-card-v-add"
          onClick={(e) => {
            e.stopPropagation();
            handleAddItem(item.id);
          }}
          disabled={pendingItemId === item.id}
          aria-label={`Agregar ${item.displayName}`}
        >
          {pendingItemId === item.id ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 1s linear infinite" }}>
              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 0 1-8 0"/>
            </svg>
          )}
          {pendingItemId === item.id ? "..." : "Agregar"}
        </button>
      </div>

      {/* Cuerpo texto */}
      <div className="menu-card-v-body">
        <h2 className="menu-card-v-name">{item.displayName}</h2>

        {item.displayDescription && (
          <p className="menu-card-v-desc">{item.displayDescription}</p>
        )}

        {item.offerPrice && item.offerPrice > 0 ? (
          <p className="menu-card-v-price">
            <span className="menu-card-v-price-offer">${item.offerPrice.toFixed(2)}</span>
            <span className="menu-card-v-price-original">${item.displayPrice.toFixed(2)}</span>
          </p>
        ) : item.displayPrice > 0 ? (
          <p className="menu-card-v-price">${item.displayPrice.toFixed(2)}</p>
        ) : (
          <p className="menu-card-v-price-consult">Consultar</p>
        )}
      </div>
    </article>
  );
}

const sortOptions: Array<"latest" | "popular"> = ["latest", "popular"];

export function MenuExperience({
  code,
  venue,
  table,
  initialMenu,
  sessionId,
  participantId,
  participantName
}: MenuExperienceProps) {
  const [menu, setMenu] = useState(initialMenu);
  const [sort, setSort] = useState<"latest" | "popular">(
    initialMenu.sort === "popular" ? "popular" : "latest"
  );
  const [sessionReady] = useState(true);
  const [activeCategory, setActiveCategory] = useState(initialMenu.categories[0]?.id ?? "all");
  const [searchQuery, setSearchQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [notice, setNotice] = useState<NoticeState>({ tone: "idle", text: "" });
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const [chipsScroll, setChipsScroll] = useState({ canLeft: false, canRight: false });

  function showToast(next: NoticeState) {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setNotice(next);
    toastTimerRef.current = setTimeout(() => {
      setNotice({ tone: "idle", text: "" });
    }, 5000);
  }
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [lightboxMedia, setLightboxMedia] = useState<{
    mediaList: Array<{ src: string; alt?: string | null; type?: string | null }>;
    activeIndex: number;
    title: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const displayVenueName = venue.name;
  const displayVenueKind = venue.kind === "foodpark" ? "Food park" : "Restaurante";

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [popoverPosition, setPopoverPosition] = useState<{ top: number; left: number; positionType: "above" | "below" | "center"; arrowLeft: number }>({ top: 0, left: 0, positionType: "center", arrowLeft: 160 });

  useEffect(() => {
    const completed = localStorage.getItem("menus_onboarding_completed");
    if (!completed) {
      setShowOnboarding(true);
    }
  }, []);

  const handleCloseOnboarding = () => {
    localStorage.setItem("menus_onboarding_completed", "true");
    setShowOnboarding(false);
  };

  const onboardingSteps = [
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
      ),
      title: "Llamar al Mesero y Pedir Cuenta",
      text: "Usa estos dos botones en la esquina superior para que te asistan o para solicitar la cuenta cuando termines de comer.",
      targetId: "tour-waiter"
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
          <line x1="3" y1="6" x2="21" y2="6"/>
          <path d="M16 10a4 4 0 0 1-8 0"/>
        </svg>
      ),
      title: "Agrega platos al instante",
      text: "Desliza para ver todas las fotos en carrusel y agrega tus favoritos al carrito presionando el botón 'Agregar'.",
      targetId: "tour-add-button"
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
        </svg>
      ),
      title: "Ver tu Orden y Enviar",
      text: "Presiona este botón flotante en cualquier momento para revisar tu pedido actual y mandarlo directo a la cocina.",
      targetId: "cart-fab-btn"
    }
  ];

  useEffect(() => {
    if (!showOnboarding) return;

    const updatePosition = () => {
      const step = onboardingSteps[onboardingStep];
      if (!step || !step.targetId) {
        setSpotlightRect(null);
        setPopoverPosition({ top: 0, left: 0, positionType: "center", arrowLeft: 160 });
        return;
      }

      const el = document.getElementById(step.targetId);
      if (el) {
        // Scroll target element to center dynamically
        el.scrollIntoView({ behavior: "smooth", block: "center" });

        // Wait brief moment for smooth scroll to finish, then calculate bounding client rect
        setTimeout(() => {
          const r = el.getBoundingClientRect();
          const scrollY = window.scrollY;
          const scrollX = window.scrollX;

          const top = r.top + scrollY;
          const left = r.left + scrollX;
          const width = r.width;
          const height = r.height;

          setSpotlightRect({ top, left, width, height });

          // Determine popover position
          const viewportHeight = window.innerHeight;
          const relativeTop = r.top;
          
          let popoverTop = 0;
          let positionType: "above" | "below" = "below";

          // If the element is in the bottom half of screen, show popover above it
          if (relativeTop > viewportHeight / 2) {
            popoverTop = top - 12; // Will be offset using translateY(-100%) in CSS to avoid blocking target
            positionType = "above";
          } else {
            popoverTop = top + height + 12;
            positionType = "below";
          }

          // Center horizontally with viewport constraints
          const popoverWidth = 320;
          const viewportWidth = window.innerWidth;
          let popoverLeft = left + width / 2 - popoverWidth / 2;
          
          // Constrain left to prevent clipping off screen
          popoverLeft = Math.max(16, Math.min(viewportWidth - popoverWidth - 16, popoverLeft));

          // Calculate precise relative arrow position pointing to element center
          const elementCenter = left + width / 2;
          const arrowLeft = elementCenter - popoverLeft;

          setPopoverPosition({ top: popoverTop, left: popoverLeft, positionType, arrowLeft });
        }, 400);
      } else {
        setSpotlightRect(null);
        setPopoverPosition({ top: 0, left: 0, positionType: "center", arrowLeft: 160 });
      }
    };

    // Delay slightly to ensure DOM render has completed
    const initTimer = setTimeout(updatePosition, 100);

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition);

    return () => {
      clearTimeout(initTimer);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition);
    };
  }, [onboardingStep, showOnboarding]);

  const displayCategories = menu.categories.map((category) => {
    return {
      ...category,
      displayName: category.name,
      displayEmoji: category.emoji,
      displayBadge: category.name
    };
  });

  const displayItems = menu.items.map((item) => {
    return {
      ...item,
      displayName: item.name,
      displayDescription: item.description,
      displayPrice: item.price,
      displayLikes: item.likes,
      displayEtaMinutes: item.etaMinutes,
      displayMedia: item.media,
      displayBadge: item.media.length > 1 ? "Carrusel" : (item.media[0]?.type ?? "image")
    };
  });

  const displayItemById = new Map(displayItems.map((item) => [item.id, item] as const));

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    menu.items.forEach((item) => {
      counts[item.categoryId] = (counts[item.categoryId] || 0) + 1;
    });
    return counts;
  }, [menu.items]);

  const filteredItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return displayItems.filter((item) => {
      const matchesCategory = activeCategory === "all" || item.categoryId === activeCategory;
      const matchesSearch =
        !normalizedQuery ||
        item.displayName.toLowerCase().includes(normalizedQuery) ||
        (item.displayDescription ?? "").toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesSearch;
    });
  }, [displayItems, activeCategory, searchQuery]);

  function isSessionExpirationError(error: unknown) {
    if (error instanceof Error) {
      const msg = error.message.toLowerCase();
      return (
        msg.includes("expired") ||
        msg.includes("token") ||
        msg.includes("no está activa") ||
        msg.includes("session_not_active")
      );
    }
    return false;
  }

  async function refreshCart() {
    try {
      const response = await getCart(sessionId);
      setCart(
        response.items.map((item) => {
          const presentation = displayItemById.get(item.menuItemId);
          return {
            id: item.id,
            menuItemId: item.menuItemId,
            name: presentation?.displayName ?? item.name,
            quantity: item.quantity,
            unitPrice: presentation?.displayPrice ?? item.unitPrice,
            etaMinutes: presentation?.displayEtaMinutes ?? item.etaMinutes
          };
        })
      );
    } catch (e) {
      if (isSessionExpirationError(e)) {
        window.location.reload();
      }
    }
  }

  async function refreshOrders() {
    try {
      const activeOrders = await getCustomerOrders(sessionId);
      setOrders(activeOrders);
    } catch (e) {
      if (isSessionExpirationError(e)) {
        window.location.reload();
      }
    }
  }

  useEffect(() => {
    if (!activeCategory && menu.categories.length > 0) {
      setActiveCategory(menu.categories[0].id);
    }
  }, [activeCategory, menu.categories]);

  // Sincroniza visibilidad de flechas y habilita drag-to-scroll con mouse
  useEffect(() => {
    const el = chipsRef.current;
    if (!el) return;

    function updateArrows() {
      if (!el) return;
      setChipsScroll({
        canLeft: el.scrollLeft > 4,
        canRight: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
      });
    }

    updateArrows();
    el.addEventListener("scroll", updateArrows, { passive: true });
    const ro = new ResizeObserver(updateArrows);
    ro.observe(el);

    // ── Drag-to-scroll con mouse ──
    let isDragging = false;
    let startX = 0;
    let startScrollLeft = 0;

    function onMouseDown(e: MouseEvent) {
      if (!el) return;
      isDragging = true;
      startX = e.pageX - el.offsetLeft;
      startScrollLeft = el.scrollLeft;
      el.classList.add("is-dragging");
    }

    function onMouseMove(e: MouseEvent) {
      if (!isDragging || !el) return;
      e.preventDefault();
      const x = e.pageX - el.offsetLeft;
      const delta = x - startX;
      el.scrollLeft = startScrollLeft - delta;
    }

    function stopDrag() {
      if (!isDragging || !el) return;
      isDragging = false;
      el.classList.remove("is-dragging");
    }

    el.addEventListener("mousedown", onMouseDown);
    el.addEventListener("mousemove", onMouseMove);
    el.addEventListener("mouseup", stopDrag);
    el.addEventListener("mouseleave", stopDrag);

    return () => {
      el.removeEventListener("scroll", updateArrows);
      ro.disconnect();
      el.removeEventListener("mousedown", onMouseDown);
      el.removeEventListener("mousemove", onMouseMove);
      el.removeEventListener("mouseup", stopDrag);
      el.removeEventListener("mouseleave", stopDrag);
    };
  }, [displayCategories.length]);


  useEffect(() => {
    void refreshCart();
    void refreshOrders();
    const interval = window.setInterval(() => {
      void refreshOrders();
    }, 5000);
    return () => window.clearInterval(interval);
  }, []);

  const cartItems = cart.reduce((count, item) => count + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const estimatedMinutes = cart.length === 0 ? 0 : Math.max(...cart.map((item) => item.etaMinutes));

  const sessionTotal = orders.reduce((sum, order) => {
    const orderSum = order.items.reduce((itemSum, item) => itemSum + item.quantity * item.unitPrice, 0);
    return sum + orderSum;
  }, 0);

  async function refreshMenu(nextSort: "latest" | "popular") {
    if (nextSort === sort) {
      return;
    }

    showToast({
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
          showToast({ tone: "error", text: message });
        }
      })();
    });
  }

  async function handleAddItem(itemId: string) {
    if (!sessionId) {
      showToast({
        tone: "info",
        text: "Preparando tu sesión..."
      });
      return;
    }

    setPendingItemId(itemId);
    try {
      const response = await addCartItem(sessionId, itemId, 1);
      setCart(
        response.items.map((item: CartItemResponse) => {
          const presentation = displayItemById.get(item.menuItemId);

          return {
            id: item.id,
            menuItemId: item.menuItemId,
            name: presentation?.displayName ?? item.name,
            quantity: item.quantity,
            unitPrice: presentation?.displayPrice ?? item.unitPrice,
            etaMinutes: presentation?.displayEtaMinutes ?? item.etaMinutes
          };
        })
      );
      showToast({
        tone: "success",
        text: "Plato agregado al carrito."
      });
    } catch (error) {
      if (isSessionExpirationError(error)) {
        window.location.reload();
        return;
      }
      showToast({
        tone: "error",
        text: error instanceof Error ? error.message : "No se pudo agregar el plato"
      });
    } finally {
      setPendingItemId(null);
    }
  }

  async function handleSubmitOrder() {
    if (!sessionId) {
      showToast({
        tone: "info",
        text: "Aún estamos preparando tu sesión."
      });
      return;
    }

    setPendingAction("order");
    try {
      const response = await submitOrder(sessionId);
      setCart([]);
      showToast({
        tone: "success",
        text: `Orden enviada correctamente (${response.orderId.slice(0, 6)}).`
      });
      void refreshOrders();
    } catch (error) {
      if (isSessionExpirationError(error)) {
        window.location.reload();
        return;
      }
      showToast({
        tone: "error",
        text: error instanceof Error ? error.message : "No se pudo enviar la orden"
      });
    } finally {
      setPendingAction(null);
    }
  }

  async function handleWaiterRequest(type: "call_waiter" | "request_bill") {
    if (!sessionId) {
      showToast({
        tone: "info",
        text: "Aún estamos preparando tu sesión."
      });
      return;
    }

    setPendingAction(type);
    try {
      await requestWaiter(sessionId, type);
      showToast({
        tone: "success",
        text: type === "call_waiter" ? "El mesero fue notificado." : "La cuenta fue solicitada."
      });
    } catch (error) {
      if (isSessionExpirationError(error)) {
        window.location.reload();
        return;
      }
      showToast({
        tone: "error",
        text: error instanceof Error ? error.message : "No se pudo enviar la solicitud"
      });
    } finally {
      setPendingAction(null);
    }
  }

  async function handleLike(itemId: string) {
    if (!sessionId) {
      showToast({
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
      showToast({
        tone: "success",
        text: "Like registrado."
      });
    } catch (error) {
      if (isSessionExpirationError(error)) {
        window.location.reload();
        return;
      }
      showToast({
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
    showToast({
      tone: "success",
      text: "Enlace copiado para compartir."
    });
  }


  const experienceStyle = {
    ["--restaurant-accent" as string]: venue.baseColor || "#1f3b85",
    ["--accent" as string]: venue.baseColor || "#1f3b85",
    ["--accent-soft" as string]: `${venue.baseColor || "#1f3b85"}16`, // 10% opacity hex
  } as React.CSSProperties;

  const venueLogo = getVenueLogo(venue.name);

  return (
    <main className="menu-shell" style={experienceStyle}>

      {/* ── HEADER COMPACTO ── */}
      <header className="menu-client-header">
        <div className="menu-client-brand">
          {venueLogo && (
            <div className="menu-client-logo">
              <img src={venueLogo} alt={`Logo de ${venue.name}`} />
            </div>
          )}
          <div className="menu-client-info">
            <p className="menu-client-table">Mesa {table.label}</p>
            <h1 className="menu-client-name">{displayVenueName}</h1>
          </div>
        </div>
        <div className="menu-client-actions" id="tour-waiter">
          <button
            className="menu-client-action-btn"
            onClick={() => handleWaiterRequest("call_waiter")}
            disabled={pendingAction === "call_waiter"}
            aria-label="Llamar mesero"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
            <span>{pendingAction === "call_waiter" ? "..." : "Mesero"}</span>
          </button>
          <button
            className="menu-client-action-btn"
            onClick={() => handleWaiterRequest("request_bill")}
            disabled={pendingAction === "request_bill"}
            aria-label="Solicitar cuenta"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1Z"/>
              <path d="M16 8H8m8 4H8m4 4H8"/>
            </svg>
            <span>{pendingAction === "request_bill" ? "..." : "Cuenta"}</span>
          </button>
        </div>
      </header>

      {notice.text && (
        <div className={`toast-notification toast-${notice.tone}`} role="alert" aria-live="polite">
          <span className="toast-icon">
            {notice.tone === "success" && (
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            )}
            {notice.tone === "error" && (
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            )}
            {notice.tone === "info" && (
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="8"/>
                <line x1="12" y1="12" x2="12" y2="16"/>
              </svg>
            )}
          </span>
          <span className="toast-text">{notice.text}</span>
          <button className="toast-close" onClick={() => setNotice({ tone: "idle", text: "" })} aria-label="Cerrar">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      )}

      {/* ── Buscador ── */}
      <div className="menu-search-wrap">
        <div className="menu-search-box">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="menu-search-icon" aria-hidden="true">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            id="menu-search-input"
            className="menu-search-input"
            type="search"
            placeholder="Buscar platos…"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
            }}
            aria-label="Buscar platos"
            autoComplete="off"
            spellCheck={false}
          />
          {searchQuery && (
            <button
              className="menu-search-clear"
              onClick={() => setSearchQuery("")}
              aria-label="Limpiar búsqueda"
              type="button"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="cat-chips-wrap">
        {chipsScroll.canLeft && (
          <button
            className="cat-scroll-btn cat-scroll-left"
            aria-label="Desplazar categorías a la izquierda"
            onClick={() => {
              chipsRef.current?.scrollBy({ left: -180, behavior: "smooth" });
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
        )}

        <div className="cat-chips" ref={chipsRef}>
          <button
            className={activeCategory === "all" ? "cat-chip cat-chip-active" : "cat-chip"}
            onClick={() => setActiveCategory("all")}
          >
            <span className="cat-chip-emoji">🍽️</span>
            <span className="cat-chip-label">Todos</span>
            <span className="cat-chip-count">{displayItems.length}</span>
          </button>

          {displayCategories.map((category) => {
            const count = categoryCounts[category.id] || 0;
            const isActive = activeCategory === category.id;
            return (
              <button
                key={category.id}
                className={isActive ? "cat-chip cat-chip-active" : "cat-chip"}
                onClick={() => setActiveCategory(category.id)}
              >
                <span className="cat-chip-emoji">{category.displayEmoji || "🍴"}</span>
                <span className="cat-chip-label">{category.displayName}</span>
                <span className="cat-chip-count">{count}</span>
              </button>
            );
          })}
        </div>

        {chipsScroll.canRight && (
          <button
            className="cat-scroll-btn cat-scroll-right"
            aria-label="Desplazar categorías a la derecha"
            onClick={() => {
              chipsRef.current?.scrollBy({ left: 180, behavior: "smooth" });
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        )}
      </div>

      <section className="menu-layout">
        <div className="feed feed-menu">
          {filteredItems.length === 0 ? (
            <div className="menu-search-empty">
              <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--muted)', opacity: 0.4 }}>
                <circle cx="11" cy="11" r="8"/>
                <line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <p style={{ color: 'var(--muted)', fontWeight: 600, marginTop: '12px' }}>Sin resultados</p>
              <p style={{ color: 'var(--muted)', fontSize: '0.85rem', opacity: 0.7 }}>
                {searchQuery
                  ? `No encontramos platos con "${searchQuery}"`
                  : "No hay platos en esta categoría"}
              </p>
              {searchQuery && (
                <button
                  className="secondary"
                  style={{ marginTop: '12px', borderRadius: '12px' }}
                  onClick={() => setSearchQuery("")}
                >
                  Limpiar búsqueda
                </button>
              )}
            </div>
          ) : filteredItems.map((item, idx) => (
            <MenuCard
              key={item.id}
              item={item}
              pendingItemId={pendingItemId}
              handleAddItem={handleAddItem}
              handleLike={handleLike}
              setLightboxMedia={setLightboxMedia}
              id={idx === 0 ? "tour-add-button" : undefined}
            />
          ))}
        </div>


        {/* Cart FAB – floating button with badge */}
        <button
          id="cart-fab-btn"
          className="cart-fab"
          onClick={() => setCartOpen(true)}
          aria-label="Ver orden"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
          </svg>
          <span className="cart-fab-label">Ver orden</span>
          {cartItems > 0 && (
            <span className="cart-fab-badge">{cartItems}</span>
          )}
        </button>

        {/* Cart drawer overlay */}
        {cartOpen && (
          <div className="cart-overlay" onClick={() => setCartOpen(false)} aria-label="Cerrar carrito" />
        )}

        {/* Cart bottom-sheet drawer */}
        <aside className={`cart-drawer ${cartOpen ? "cart-drawer-open" : ""}`}>
          {/* Drawer handle */}
          <div className="cart-drawer-handle" onClick={() => setCartOpen(false)}>
            <div className="cart-drawer-handle-bar" />
          </div>

          <div className="cart-drawer-head">
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)' }}>Tu orden</h3>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--muted)' }}>
                Mesa {table.label} · {cartItems} {cartItems === 1 ? 'ítem' : 'ítems'}
              </p>
            </div>
            <button className="cart-drawer-close" onClick={() => setCartOpen(false)} aria-label="Cerrar">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>

          <div className="cart-drawer-body">
            {cart.length === 0 ? (
              <div className="cart-empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--muted)', opacity: 0.4 }}>
                  <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                </svg>
                <p style={{ color: 'var(--muted)', marginTop: '12px', fontWeight: 500 }}>Aún no agregaste platos</p>
                <p style={{ color: 'var(--muted)', fontSize: '0.85rem', opacity: 0.7 }}>Explorá el menú y agregá lo que quieras pedir</p>
                <button className="secondary" style={{ marginTop: '16px', borderRadius: '12px' }} onClick={() => setCartOpen(false)}>Explorar menú</button>
              </div>
            ) : (
              <>
                <div className="cart-drawer-lines">
                  {cart.map((item) => (
                    <div key={item.id} className="cart-drawer-row">
                      <div className="cart-drawer-row-info">
                        <span className="cart-drawer-row-qty">{item.quantity}×</span>
                        <span className="cart-drawer-row-name">{item.name}</span>
                      </div>
                      <strong className="cart-drawer-row-price">
                        {item.unitPrice > 0 ? `$${(item.unitPrice * item.quantity).toFixed(2)}` : "—"}
                      </strong>
                    </div>
                  ))}
                </div>

                {cartTotal > 0 && (
                  <div className="cart-drawer-subtotal">
                    <span>Subtotal</span>
                    <strong>${cartTotal.toFixed(2)}</strong>
                  </div>
                )}

                {estimatedMinutes > 0 && (
                  <div className="cart-drawer-eta">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
                      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                    </svg>
                    Tiempo estimado: {estimatedMinutes} min
                  </div>
                )}

                <button
                  className="primary"
                  onClick={async () => { await handleSubmitOrder(); setCartOpen(false); }}
                  disabled={!sessionReady || cart.length === 0 || pendingAction === "order"}
                  style={{ width: '100%', borderRadius: '14px', height: '52px', fontSize: '1rem', fontWeight: 700, marginTop: '8px', background: 'var(--accent)' }}
                >
                  {pendingAction === "order" ? (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px', animation: 'spin 1s linear infinite' }}>
                        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                      </svg>
                      Enviando a cocina...
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px' }}>
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                        <polyline points="22 4 12 14.01 9 11.01"/>
                      </svg>
                      Enviar orden a cocina
                    </>
                  )}
                </button>
              </>
            )}

            {orders.length > 0 && (
              <div className="cart-drawer-history">
                <div className="cart-drawer-history-head">
                  <h4>Consumo de la mesa</h4>
                  {sessionTotal > 0 && <span className="cart-drawer-history-total">${sessionTotal.toFixed(2)}</span>}
                </div>
                {orders.map((order) => (
                  <div key={order.id} className="cart-drawer-order">
                    <div className="cart-drawer-order-head">
                      <span className="cart-drawer-order-name">
                        {order.participantName}
                        <small>#{order.id.slice(-4).toUpperCase()}</small>
                      </span>
                      <span className={`status-pill status-${order.status}`} style={{ fontSize: '0.72rem' }}>
                        {order.status === "submitted" ? "Enviado" :
                         order.status === "accepted" ? "Aceptado" :
                         order.status === "in_kitchen" ? "En cocina" :
                         order.status === "served" ? "Servido" : order.status}
                      </span>
                    </div>
                    <ul className="cart-drawer-order-items">
                      {order.items.map((item, idx) => (
                        <li key={idx}>
                          {item.quantity}× {item.title}
                          {item.unitPrice > 0 && <span>${item.unitPrice.toFixed(2)}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </section>

      {/* ── LIGHTBOX MODAL ── */}
      {lightboxMedia && (
        <div
          className="menu-lightbox"
          onClick={() => setLightboxMedia(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            className="menu-lightbox-close"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxMedia(null);
            }}
            aria-label="Cerrar vista"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>

          {/* Flecha izquierda del lightbox */}
          {lightboxMedia.mediaList.length > 1 && (
            <button
              className="menu-lightbox-arrow menu-lightbox-arrow-left"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxMedia((prev) => {
                  if (!prev) return null;
                  return {
                    ...prev,
                    activeIndex: (prev.activeIndex - 1 + prev.mediaList.length) % prev.mediaList.length
                  };
                });
              }}
              aria-label="Anterior recurso"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            </button>
          )}

          <div className="menu-lightbox-content" onClick={(e) => e.stopPropagation()}>
            <div className="menu-lightbox-media">
              {lightboxMedia.mediaList[lightboxMedia.activeIndex]?.type === "video" ? (
                <video controls autoPlay playsInline loop>
                  <source src={lightboxMedia.mediaList[lightboxMedia.activeIndex].src} />
                </video>
              ) : (
                <img
                  src={lightboxMedia.mediaList[lightboxMedia.activeIndex]?.src}
                  alt={lightboxMedia.mediaList[lightboxMedia.activeIndex]?.alt || lightboxMedia.title}
                />
              )}
            </div>
            <div style={{ textAlign: "center" }}>
              <p className="menu-lightbox-caption">{lightboxMedia.title}</p>
              {lightboxMedia.mediaList.length > 1 && (
                <span className="menu-lightbox-counter">
                  {lightboxMedia.activeIndex + 1} de {lightboxMedia.mediaList.length}
                </span>
              )}
            </div>
          </div>

          {/* Flecha derecha del lightbox */}
          {lightboxMedia.mediaList.length > 1 && (
            <button
              className="menu-lightbox-arrow menu-lightbox-arrow-right"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxMedia((prev) => {
                  if (!prev) return null;
                  return {
                    ...prev,
                    activeIndex: (prev.activeIndex + 1) % prev.mediaList.length
                  };
                });
              }}
              aria-label="Siguiente recurso"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </button>
          )}
        </div>
      )}
      {/* ── INTERACTIVE ONBOARDING TOUR (SPOTLIGHT) ── */}
      {showOnboarding && (
        <div className="menu-tour-overlay">
          {/* Spotlight Highlight Box (Shadows Mask) */}
          {spotlightRect && (
            <div
              className="menu-tour-spotlight-mask"
              style={{
                top: `${spotlightRect.top}px`,
                left: `${spotlightRect.left}px`,
                width: `${spotlightRect.width}px`,
                height: `${spotlightRect.height}px`
              }}
            >
              {/* Pulsing Concentric Beacon */}
              <div className="menu-tour-spotlight-pulse" />
            </div>
          )}

          {/* Popover Bubble */}
          <div
            className={`menu-tour-popover menu-tour-popover-${popoverPosition.positionType}`}
            style={{
              top: `${popoverPosition.top}px`,
              left: `${popoverPosition.left}px`
            }}
          >
            {/* Arrow pointing exactly to highlighted target element */}
            <div
              className={`menu-tour-arrow ${
                popoverPosition.positionType === "above"
                  ? "menu-tour-arrow-down"
                  : "menu-tour-arrow-up"
              }`}
              style={{ left: `${popoverPosition.arrowLeft}px` }}
            />

            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start", marginBottom: "12px" }}>
              <div style={{ display: "inline-flex", padding: "8px", background: "#f8fafc", borderRadius: "10px" }} aria-hidden="true">
                {onboardingSteps[onboardingStep].icon}
              </div>
              <div style={{ flex: 1 }}>
                <h3 className="menu-tour-title" style={{ fontSize: "0.96rem", margin: "4px 0 0", color: "var(--ink)", fontWeight: 800 }}>
                  {onboardingSteps[onboardingStep].title}
                </h3>
                <p className="menu-tour-text" style={{ fontSize: "0.82rem", margin: "6px 0 0", lineHeight: 1.45, color: "var(--muted)" }}>
                  {onboardingSteps[onboardingStep].text}
                </p>
              </div>
            </div>

            <footer className="menu-tour-footer" style={{ borderTop: "1px solid rgba(148, 163, 184, 0.08)", paddingTop: "12px" }}>
              <div style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center" }}>
                <div className="menu-tour-dots">
                  {onboardingSteps.map((_, idx) => (
                    <span
                      key={idx}
                      className={`menu-tour-dot ${
                        idx === onboardingStep ? "menu-tour-dot-active" : ""
                      }`}
                    />
                  ))}
                </div>

                <div className="menu-tour-actions" style={{ width: "auto", gap: "8px" }}>
                  {onboardingStep > 0 && (
                    <button
                      className="menu-tour-btn menu-tour-btn-secondary"
                      onClick={() => setOnboardingStep((prev) => prev - 1)}
                      style={{ padding: "0 12px", height: "32px", width: "auto", flex: "none" }}
                    >
                      Atrás
                    </button>
                  )}
                  <button
                    className="menu-tour-btn menu-tour-btn-primary"
                    onClick={() => {
                      if (onboardingStep < onboardingSteps.length - 1) {
                        setOnboardingStep((prev) => prev + 1);
                      } else {
                        handleCloseOnboarding();
                      }
                    }}
                    style={{ padding: "0 16px", height: "32px", width: "auto", flex: "none" }}
                  >
                    {onboardingStep === onboardingSteps.length - 1
                      ? "¡Entendido!"
                      : "Siguiente"}
                  </button>
                </div>
              </div>

              <button
                className="menu-tour-skip-btn"
                onClick={handleCloseOnboarding}
                style={{ margin: "4px 0 0", padding: 0 }}
              >
                Omitir tutorial
              </button>
            </footer>
          </div>
        </div>
      )}
    </main>
  );
}
