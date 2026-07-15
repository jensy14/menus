"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { AdminMenuCategory } from "../lib/api";
import {
  createAdminMenuCategory,
  createAdminMenuItem,
  updateAdminMenuCategory,
  updateAdminMenuItem
} from "../lib/api";

type AdminMenuPanelProps = {
  venueId: string;
  menu: AdminMenuCategory[];
  currentUserName: string;
};

const pageSizes = [10, 25, 50, 100];

function formatMoney(value: number) {
  const num = new Intl.NumberFormat("es-DO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
  return `$ ${num}`;
}

function formatDateTime(value: string | null | undefined) {
  const date = new Date(value ?? "");
  if (Number.isNaN(date.getTime())) {
    return "Sin fecha";
  }

  return date.toLocaleString("es-DO", {
    timeZone: "America/Santo_Domingo",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

type MenuItemDraft = {
  categoryId: string;
  name: string;
  description: string;
  descriptionLong: string;
  ingredients: string;
  allergens: string;
  calories: string;
  price: string;
  offerPrice: string;
  offerLabel: string;
  featured: boolean;
  sortOrder: string;
  etaMinutes: string;
  mediaType: "image" | "video";
  media: Array<{
    id: string;
    type: "image" | "video";
    src: string;
    alt: string;
    fileName: string;
    file?: File | null;
  }>;
  active: boolean;
};

type CategoryDraft = {
  name: string;
  emoji: string;
  order: string;
  active: boolean;
};

function createItemDraft(item?: AdminMenuCategory["items"][number], categoryId?: string): MenuItemDraft {
  if (item) {
    const media = item.media ?? [];
    return {
      categoryId: item.categoryId,
      name: item.name,
      description: item.description,
      descriptionLong: item.descriptionLong ?? "",
      ingredients: (item.ingredients ?? []).join(", "),
      allergens: (item.allergens ?? []).join(", "),
      calories: item.calories === null ? "" : String(item.calories),
      price: item.price.toFixed(2),
      offerPrice: item.offerPrice === null ? "" : item.offerPrice.toFixed(2),
      offerLabel: item.offerLabel ?? "",
      featured: item.featured,
      sortOrder: String(item.sortOrder ?? 0),
      etaMinutes: String(item.etaMinutes),
      mediaType: media.some((entry) => entry.type === "video") ? "video" : "image",
      media: media.length
        ? media.map((entry) => ({
            id: `${entry.type}-${entry.order}-${entry.src}`,
            type: entry.type === "video" ? "video" : "image",
            src: entry.src,
            alt: entry.alt,
            fileName: entry.src.split("/").pop() ?? "media",
            file: null
          }))
        : [
            {
              id: "cover",
              type: "image",
              src: "/botana/empanadas-queso.webp",
              alt: "Foto del plato",
              fileName: "empanadas-queso.webp",
              file: null
            }
          ],
      active: item.active
    };
  }

  return {
    categoryId: categoryId ?? "",
    name: "",
    description: "",
    descriptionLong: "",
    ingredients: "",
    allergens: "",
    calories: "",
    price: "8.50",
    offerPrice: "",
    offerLabel: "",
    featured: false,
    sortOrder: "0",
    etaMinutes: "10",
    mediaType: "image",
    media: [
      {
        id: "cover",
        type: "image",
        src: "/botana/empanadas-queso.webp",
        alt: "Foto del plato",
        fileName: "empanadas-queso.webp",
        file: null
      }
    ],
    active: true
  };
}

function makeMediaId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function createCategoryDraft(category?: AdminMenuCategory): CategoryDraft {
  if (category) {
    return {
      name: category.name,
      emoji: category.emoji ?? "•",
      order: String(category.order),
      active: category.active
    };
  }

  return {
    name: "",
    emoji: "🍽️",
    order: "1",
    active: true
  };
}

export function AdminMenuPanel({ venueId, menu, currentUserName }: AdminMenuPanelProps) {
  const router = useRouter();
  const categories = menu ?? [];
  const items = useMemo(
    () =>
      categories.flatMap((category) =>
        category.items.map((item) => ({
          ...item,
          categoryName: category.name,
          categoryEmoji: category.emoji,
          categoryActive: category.active,
          categoryOrder: category.order
        }))
      ),
    [categories]
  );
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"items" | "categories">("items");
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [itemSearch, setItemSearch] = useState("");
  const [itemCategoryFilter, setItemCategoryFilter] = useState<"all" | string>("all");
  const [itemStatusFilter, setItemStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [itemPageSize, setItemPageSize] = useState(10);
  const [itemPage, setItemPage] = useState(1);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(items[0]?.id ?? null);
  const [itemMode, setItemMode] = useState<"list" | "create">("list");
  const [itemEditing, setItemEditing] = useState(false);
  const [itemDraft, setItemDraft] = useState<MenuItemDraft>(createItemDraft(items[0], categories[0]?.id));

  const [categorySearch, setCategorySearch] = useState("");
  const [categoryStatusFilter, setCategoryStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [categoryPageSize, setCategoryPageSize] = useState(10);
  const [categoryPage, setCategoryPage] = useState(1);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(categories[0]?.id ?? null);
  const [categoryMode, setCategoryMode] = useState<"list" | "create">("list");
  const [categoryEditing, setCategoryEditing] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState<CategoryDraft>(createCategoryDraft(categories[0]));
  const [mediaPreview, setMediaPreview] = useState<null | MenuItemDraft["media"][number]>(null);
  const [mediaPendingDelete, setMediaPendingDelete] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!mediaPreview) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMediaPreview(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mediaPreview]);

  useEffect(() => {
    if (itemMode === "create") {
      setItemDraft(createItemDraft(undefined, itemCategoryFilter === "all" ? categories[0]?.id ?? "" : itemCategoryFilter));
      setItemEditing(true);
      return;
    }

    const selected = items.find((item) => item.id === selectedItemId) ?? items[0];
    if (selected) {
      setSelectedItemId(selected.id);
      setItemDraft(createItemDraft(selected, selected.categoryId));
    }
  }, [categories, itemCategoryFilter, itemMode, items, selectedItemId]);

  useEffect(() => {
    if (categoryMode === "create") {
      setCategoryDraft(createCategoryDraft(undefined));
      setCategoryEditing(true);
      return;
    }

    const selected = categories.find((category) => category.id === selectedCategoryId) ?? categories[0];
    if (selected) {
      setSelectedCategoryId(selected.id);
      setCategoryDraft(createCategoryDraft(selected));
      setCategoryEditing(false);
    }
  }, [categories, categoryMode, selectedCategoryId]);

  useEffect(() => {
    if (itemMode === "list" && items.length > 0 && !items.some((item) => item.id === selectedItemId)) {
      setSelectedItemId(items[0].id);
    }
  }, [itemMode, items, selectedItemId]);

  useEffect(() => {
    if (categoryMode === "list" && categories.length > 0 && !categories.some((category) => category.id === selectedCategoryId)) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, categoryMode, selectedCategoryId]);

  const filteredItems = useMemo(() => {
    const term = itemSearch.trim().toLowerCase();
    return items.filter((item) => {
      const matchesSearch =
        term.length === 0 ||
        item.name.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term);
      const matchesCategory = itemCategoryFilter === "all" || item.categoryId === itemCategoryFilter;
      const matchesStatus =
        itemStatusFilter === "all" ||
        (itemStatusFilter === "active" ? item.active : !item.active);
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [itemCategoryFilter, itemSearch, itemStatusFilter, items]);

  const filteredCategories = useMemo(() => {
    const term = categorySearch.trim().toLowerCase();
    return categories.filter((category) => {
      const matchesSearch = term.length === 0 || category.name.toLowerCase().includes(term);
      const matchesStatus =
        categoryStatusFilter === "all" ||
        (categoryStatusFilter === "active" ? category.active : !category.active);
      return matchesSearch && matchesStatus;
    });
  }, [categories, categorySearch, categoryStatusFilter]);

  const itemTotalPages = Math.max(1, Math.ceil(filteredItems.length / itemPageSize));
  const categoryTotalPages = Math.max(1, Math.ceil(filteredCategories.length / categoryPageSize));
  const safeItemPage = Math.min(itemPage, itemTotalPages);
  const safeCategoryPage = Math.min(categoryPage, categoryTotalPages);
  const pagedItems = filteredItems.slice((safeItemPage - 1) * itemPageSize, safeItemPage * itemPageSize);
  const pagedCategories = filteredCategories.slice(
    (safeCategoryPage - 1) * categoryPageSize,
    safeCategoryPage * categoryPageSize
  );
  const selectedItem = itemMode === "create" ? null : items.find((item) => item.id === selectedItemId) ?? filteredItems[0] ?? null;
  const selectedCategory =
    categoryMode === "create" ? null : categories.find((category) => category.id === selectedCategoryId) ?? filteredCategories[0] ?? null;

  useEffect(() => {
    if (itemPage > itemTotalPages) {
      setItemPage(itemTotalPages);
    }
  }, [itemPage, itemTotalPages]);

  useEffect(() => {
    if (categoryPage > categoryTotalPages) {
      setCategoryPage(categoryTotalPages);
    }
  }, [categoryPage, categoryTotalPages]);

  async function runAction(
    action: string,
    task: () => Promise<unknown>,
    successMessage: string,
    afterSuccess?: () => void
  ) {
    setSaving(action);
    setToast("Guardando cambios...");

    try {
      await task();
      setToast(successMessage);
      afterSuccess?.();
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setToast(error instanceof Error ? error.message : "No se pudo completar la acción");
    } finally {
      setSaving(null);
    }
  }

  async function saveItem() {
    const mediaPayload = itemDraft.media.map((entry, index) => ({
      clientId: entry.id,
      type: entry.type,
      alt: entry.alt,
      order: index,
      existingSrc: entry.file ? undefined : entry.src
    }));

    const buildMediaFormData = () => {
      const formData = new FormData();
      formData.append("venueId", venueId);
      formData.append("categoryId", itemDraft.categoryId);
      formData.append("name", itemDraft.name);
      formData.append("description", itemDraft.description);
      formData.append("descriptionLong", itemDraft.descriptionLong);
      formData.append("ingredients", itemDraft.ingredients);
      formData.append("allergens", itemDraft.allergens);
      formData.append("calories", itemDraft.calories);
      formData.append("price", itemDraft.price);
      formData.append("offerPrice", itemDraft.offerPrice);
      formData.append("offerLabel", itemDraft.offerLabel);
      formData.append("featured", String(itemDraft.featured));
      formData.append("sortOrder", itemDraft.sortOrder);
      formData.append("etaMinutes", itemDraft.etaMinutes);
      formData.append("active", String(itemDraft.active));
      formData.append("media", JSON.stringify(mediaPayload));

      itemDraft.media.forEach((entry) => {
        if (entry.file) {
          formData.append(`media_file_${entry.id}`, entry.file, entry.file.name);
        }
      });

      return formData;
    };

    if (itemMode === "create") {
      await runAction(
        "create-item",
        () => createAdminMenuItem(buildMediaFormData()),
        "Plato creado",
        () => {
          setItemDialogOpen(false);
          setItemEditing(false);
          setItemMode("list");
        }
      );
      return;
    }

    if (!selectedItem) {
      return;
    }

    await runAction(
      `update-item-${selectedItem.id}`,
      () => {
        const formData = buildMediaFormData();
        formData.set("name", itemDraft.name);
        formData.set("description", itemDraft.description);
        formData.set("descriptionLong", itemDraft.descriptionLong);
        formData.set("ingredients", itemDraft.ingredients);
        formData.set("allergens", itemDraft.allergens);
        formData.set("calories", itemDraft.calories);
        formData.set("price", itemDraft.price);
        formData.set("offerPrice", itemDraft.offerPrice);
        formData.set("offerLabel", itemDraft.offerLabel);
        formData.set("featured", String(itemDraft.featured));
        formData.set("sortOrder", itemDraft.sortOrder);
        formData.set("etaMinutes", itemDraft.etaMinutes);
        formData.set("active", String(itemDraft.active));
        formData.set("categoryId", itemDraft.categoryId);
        return updateAdminMenuItem(selectedItem.id, formData);
      },
      "Plato actualizado",
      () => {
        setItemDialogOpen(false);
        setItemEditing(false);
        setItemMode("list");
      }
    );
  }

  async function handleMediaSelection(files: FileList | null) {
    if (!files || files.length === 0) {
      return;
    }

    const nextMedia: MenuItemDraft["media"] = Array.from(files).map((file) => {
      const type = file.type.startsWith("video/") ? "video" : "image";

      return {
        id: makeMediaId(type),
        type,
        src: URL.createObjectURL(file),
        alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
        fileName: file.name,
        file
      };
    });

    setItemDraft((current) => ({
      ...current,
      media: [...current.media, ...nextMedia],
      mediaType: nextMedia.some((entry) => entry.type === "video") ? "video" : "image"
    }));
    setItemEditing(true);
  }

  function removeMedia(mediaId: string) {
    let mediaToRemove: MenuItemDraft["media"][number] | undefined;
    setItemDraft((current) => {
      mediaToRemove = current.media.find((entry) => entry.id === mediaId);
      return {
        ...current,
        media: current.media.filter((entry) => entry.id !== mediaId)
      };
    });
    if (mediaToRemove?.src.startsWith("blob:")) {
      URL.revokeObjectURL(mediaToRemove.src);
    }
    setItemEditing(true);
  }

  function reorderMedia(mediaId: string, direction: "up" | "down") {
    setItemDraft((current) => {
      const index = current.media.findIndex((entry) => entry.id === mediaId);
      if (index < 0) {
        return current;
      }

      const nextIndex = direction === "up" ? index - 1 : index + 1;
      if (nextIndex < 0 || nextIndex >= current.media.length) {
        return current;
      }

      const media = [...current.media];
      const [moved] = media.splice(index, 1);
      media.splice(nextIndex, 0, moved);
      return { ...current, media };
    });
    setItemEditing(true);
  }

  async function saveCategory() {
    if (categoryMode === "create") {
      await runAction(
        "create-category",
        () =>
          createAdminMenuCategory({
            venueId,
            name: categoryDraft.name,
            emoji: categoryDraft.emoji,
            order: Number(categoryDraft.order)
          }),
        "Categoría creada",
        () => {
          setCategoryDialogOpen(false);
          setCategoryEditing(false);
          setCategoryMode("list");
        }
      );
      return;
    }

    if (!selectedCategory) {
      return;
    }

    await runAction(
      `update-category-${selectedCategory.id}`,
      () =>
        updateAdminMenuCategory(selectedCategory.id, {
          name: categoryDraft.name,
          emoji: categoryDraft.emoji,
          order: Number(categoryDraft.order),
          active: categoryDraft.active
        }),
      "Categoría actualizada",
      () => {
        setCategoryDialogOpen(false);
        setCategoryEditing(false);
        setCategoryMode("list");
      }
    );
  }

  const summary = {
    categories: categories.length,
    items: items.length,
    likes: items.reduce((sum, item) => sum + item.likes, 0),
    activeItems: items.filter((item) => item.active).length
  };
  const itemCreatedAt = selectedItem?.createdAt ?? selectedItem?.updatedAt ?? new Date().toISOString();
  const itemUpdatedAt = selectedItem?.updatedAt ?? selectedItem?.createdAt ?? itemCreatedAt;

  return (
    <div className="admin-content">
      {toast ? <div className="admin-toast console-toast">{toast}</div> : null}
      <section className="admin-section">
        <div className="admin-section-head admin-section-head-compact" style={{ display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "center", width: "100%", paddingBottom: "8px" }}>
          <div>
            <p className="admin-section-kicker">Menú</p>
            <h2 style={{ margin: 0 }}>Categorías y platos</h2>
          </div>
        </div>


      </section>

      <section className="admin-crud-grid admin-crud-grid-single">
        {activeTab === "items" ? (
          <>
            <article className="admin-crud-card">
              <div className="admin-crud-toolbar-wrapper">
                <div className="admin-crud-search-row">
                  <div className="search-input-wrapper">
                    {/* Buscador intuitivo con lupa */}
                    <div className="search-box">
                      <svg className="search-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <input
                        className="admin-input search-input-with-icon"
                        value={itemSearch}
                        onChange={(event) => {
                          setItemSearch(event.target.value);
                          setItemPage(1);
                        }}
                        placeholder="Buscar por nombre o descripción..."
                      />
                    </div>

                    {/* Botón de Filtros (sliders) */}
                    <button
                      type="button"
                      className={`admin-filter-toggle-btn-icon ${showFilters ? "active" : ""}`}
                      onClick={() => setShowFilters(!showFilters)}
                      aria-label="Filtrar platos"
                      title="Filtros"
                    >
                      <svg className="filter-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                      </svg>
                    </button>

                    {/* Botón + circular al lado del botón de filtros */}
                    <button
                      className="admin-fab-circular"
                      type="button"
                      onClick={() => {
                        setItemMode("create");
                        setItemDraft(createItemDraft(undefined, categories[0]?.id));
                        setSelectedItemId(null);
                        setItemEditing(true);
                        setItemDialogOpen(true);
                        setCategoryDialogOpen(false);
                      }}
                      aria-label="Nuevo plato"
                      title="Nuevo plato"
                    >
                      <span>+</span>
                    </button>
                  </div>
                </div>

                {showFilters && (
                  <div className="admin-crud-filters-expanded">
                    {/* Selector de Vista (Platos / Categorías) */}
                    <label className="admin-crud-filter">
                      <span>Ver listado de</span>
                      <select
                        className="admin-select"
                        value={activeTab}
                        onChange={(event) => {
                          const tab = event.target.value as "items" | "categories";
                          setActiveTab(tab);
                          setItemDialogOpen(false);
                          setCategoryDialogOpen(false);
                        }}
                      >
                        <option value="items">Platos</option>
                        <option value="categories">Categorías</option>
                      </select>
                    </label>

                    <label className="admin-crud-filter">
                      <span>Categoría</span>
                      <select
                        className="admin-select"
                        value={itemCategoryFilter}
                        onChange={(event) => {
                          setItemCategoryFilter(event.target.value);
                          setItemPage(1);
                        }}
                      >
                        <option value="all">Todas</option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="admin-crud-filter">
                      <span>Estado</span>
                      <select
                        className="admin-select"
                        value={itemStatusFilter}
                        onChange={(event) => {
                          setItemStatusFilter(event.target.value as typeof itemStatusFilter);
                          setItemPage(1);
                        }}
                      >
                        <option value="all">Todos</option>
                        <option value="active">Activos</option>
                        <option value="inactive">Inactivos</option>
                      </select>
                    </label>
                  </div>
                )}
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table desktop-only-table">
                  <thead>
                    <tr>
                      <th>Plato</th>
                      <th>Categoría</th>
                      <th>Precio</th>
                      <th>Likes</th>
                      <th>Destacado</th>
                      <th>Estado</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {pagedItems.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="admin-empty-inline">
                          No hay platos con esos filtros.
                        </td>
                      </tr>
                    ) : (
                      pagedItems.map((item) => (
                        <tr
                          key={item.id}
                          className={item.id === selectedItem?.id ? "is-selected" : ""}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            setActiveTab("items");
                            setItemMode("list");
                            setSelectedItemId(item.id);
                            setItemDraft(createItemDraft(item, item.categoryId));
                            setItemEditing(true);
                            setItemDialogOpen(true);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              setActiveTab("items");
                              setItemMode("list");
                              setSelectedItemId(item.id);
                              setItemDraft(createItemDraft(item, item.categoryId));
                              setItemEditing(true);
                              setItemDialogOpen(true);
                            }
                          }}
                        >
                          <td>
                            <strong>{item.name}</strong>
                          </td>
                          <td>{item.categoryName}</td>
                          <td>{formatMoney(item.price)}</td>
                          <td>{item.likes}</td>
                          <td>{item.featured ? "Sí" : "No"}</td>
                          <td>
                            <span
                              className={`admin-status-dot ${item.active ? "is-active" : "is-inactive"}`}
                              title={item.active ? "Activo" : "Inactivo"}
                            />
                          </td>
                          <td className="admin-row-arrow">›</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                {/* ── Vista responsiva móvil (Listado de Tarjetas para Platos) ── */}
                <div className="admin-menu-mobile-list mobile-only-list">
                  {pagedItems.length === 0 ? (
                    <div className="admin-empty-inline">
                      No hay platos con esos filtros.
                    </div>
                  ) : (
                    pagedItems.map((item) => (
                      <div
                        key={item.id}
                        className={`admin-mobile-card ${item.id === selectedItem?.id ? "is-selected" : ""}`}
                        role="button"
                        onClick={() => {
                          setActiveTab("items");
                          setItemMode("list");
                          setSelectedItemId(item.id);
                          setItemDraft(createItemDraft(item, item.categoryId));
                          setItemEditing(true);
                          setItemDialogOpen(true);
                        }}
                      >
                        <div className="mobile-card-row-content">
                          <div className="mobile-card-main-info">
                            <div className="mobile-card-name-line">
                              <strong className="mobile-card-name">{item.name}</strong>
                              <span
                                className={`admin-status-dot ${item.active ? "is-active" : "is-inactive"}`}
                                title={item.active ? "Activo" : "Inactivo"}
                              />
                            </div>
                            <div className="mobile-card-sub-line">
                              <span className="mobile-card-category">{item.categoryName}</span>
                              <span className="mobile-card-divider">•</span>
                              <span className="mobile-card-price-compact">{formatMoney(item.price)}</span>
                              <span className="mobile-card-divider">•</span>
                              <span className="mobile-card-likes-compact">
                                <svg className="likes-icon-inline" fill="currentColor" viewBox="0 0 24 24" style={{ width: "11px", height: "11px", color: "#64748b" }}>
                                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                                </svg>
                                {item.likes} likes
                              </span>
                              {item.featured ? (
                                <>
                                  <span className="mobile-card-divider">•</span>
                                  <span className="mobile-card-featured-compact">
                                    <svg className="featured-icon-inline" fill="currentColor" viewBox="0 0 24 24" style={{ width: "11px", height: "11px", color: "#eab308" }}>
                                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                                    </svg>
                                    Destacado
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </div>
                          <span className="mobile-card-arrow-container">
                            <span className="mobile-card-arrow">›</span>
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="admin-table-footer">
                <p>
                  Mostrando {filteredItems.length === 0 ? 0 : (safeItemPage - 1) * itemPageSize + 1} a{" "}
                  {Math.min(safeItemPage * itemPageSize, filteredItems.length)} de {filteredItems.length} registros
                </p>

                <div className="admin-pagination">
                  <label className="admin-pagination-size">
                    <span>Mostrar:</span>
                    <select
                      className="admin-select"
                      value={itemPageSize}
                      onChange={(event) => {
                        setItemPageSize(Number(event.target.value));
                        setItemPage(1);
                      }}
                    >
                      {pageSizes.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="admin-pagination-buttons">
                    <button
                      className="admin-button admin-button-secondary admin-button-small"
                      type="button"
                      onClick={() => setItemPage((current) => Math.max(1, current - 1))}
                      disabled={safeItemPage <= 1}
                    >
                      ‹
                    </button>
                    <span className="admin-pagination-current">
                      {safeItemPage} / {itemTotalPages}
                    </span>
                    <button
                      className="admin-button admin-button-secondary admin-button-small"
                      type="button"
                      onClick={() => setItemPage((current) => Math.min(itemTotalPages, current + 1))}
                      disabled={safeItemPage >= itemTotalPages}
                    >
                      ›
                    </button>
                  </div>
                </div>
              </div>
            </article>

            {itemDialogOpen ? (
              <div className="admin-modal-backdrop" role="presentation" onClick={() => setItemDialogOpen(false)}>
                <article
                  className="admin-modal"
                  role="dialog"
                  aria-modal="true"
                                onClick={(event) => event.stopPropagation()}
                >
                  <div className="admin-card-head">
                    <div>
                      <h3 id="menu-item-modal-title">
                        {itemMode === "create" ? "Crear plato" : "Editar plato"}
                      </h3>
                    </div>
                    <div className="admin-detail-actions">
                      <button
                        className="admin-button-close-round"
                        type="button"
                        onClick={() => {
                          setItemDialogOpen(false);
                          setItemEditing(false);
                        }}
                        aria-label="Cerrar"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {selectedItem || itemMode === "create" ? (
                    <>

                  <div className="admin-detail-grid">
                    <section className="admin-detail-section">
                      <div className="admin-card-head">
                        <div>
                          <p className="admin-section-kicker">Información general</p>
                          <h4>Datos del plato</h4>
                        </div>
                      </div>

                      <label className="admin-field">
                        <span>Nombre</span>
                        <input
                          className="admin-input"
                          value={itemDraft.name}
                          onChange={(event) => setItemDraft((current) => ({ ...current, name: event.target.value }))}
                          disabled={!itemEditing}
                        />
                      </label>

                      <label className="admin-field">
                        <span>Categoría</span>
                        <select
                          className="admin-select"
                          value={itemDraft.categoryId}
                          onChange={(event) => setItemDraft((current) => ({ ...current, categoryId: event.target.value }))}
                          disabled={!itemEditing}
                        >
                          <option value="">Selecciona una categoría</option>
                          {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </section>

                    <section className="admin-detail-section">
                      <div className="admin-card-head">
                        <div>
                          <p className="admin-section-kicker">Resumen</p>
                          <h4>Precio y estado</h4>
                        </div>
                      </div>

                      <div className="admin-field-grid">
                        <label className="admin-field">
                          <span>Precio</span>
                          <input
                            className="admin-input"
                            type="number"
                            step="0.01"
                            value={itemDraft.price}
                            onChange={(event) => setItemDraft((current) => ({ ...current, price: event.target.value }))}
                            disabled={!itemEditing}
                          />
                        </label>

                        <label className="admin-field">
                          <span>Precio oferta</span>
                          <input
                            className="admin-input"
                            type="number"
                            step="0.01"
                            value={itemDraft.offerPrice}
                            onChange={(event) => setItemDraft((current) => ({ ...current, offerPrice: event.target.value }))}
                            disabled={!itemEditing}
                            placeholder="Opcional"
                          />
                        </label>

                        <label className="admin-field">
                          <span>Tiempo estimado (min)</span>
                          <input
                            className="admin-input"
                            type="number"
                            value={itemDraft.etaMinutes}
                            onChange={(event) => setItemDraft((current) => ({ ...current, etaMinutes: event.target.value }))}
                            disabled={!itemEditing}
                          />
                        </label>

                        <label className="admin-field">
                          <span>Orden</span>
                          <input
                            className="admin-input"
                            type="number"
                            value={itemDraft.sortOrder}
                            onChange={(event) => setItemDraft((current) => ({ ...current, sortOrder: event.target.value }))}
                            disabled={!itemEditing}
                          />
                        </label>
                      </div>

                      <label className="admin-field">
                        <span>Etiqueta de oferta</span>
                        <input
                          className="admin-input"
                          value={itemDraft.offerLabel}
                          onChange={(event) => setItemDraft((current) => ({ ...current, offerLabel: event.target.value }))}
                          disabled={!itemEditing}
                          placeholder="Ej. 2x1, combo almuerzo"
                        />
                      </label>

                      <label className="admin-field">
                        <span>Destacado</span>
                        <select
                          className="admin-select"
                          value={itemDraft.featured ? "yes" : "no"}
                          onChange={(event) => setItemDraft((current) => ({ ...current, featured: event.target.value === "yes" }))}
                          disabled={!itemEditing}
                        >
                          <option value="no">No</option>
                          <option value="yes">Sí</option>
                        </select>
                      </label>

                      <label className="admin-field">
                        <span>Ingredientes</span>
                        <textarea
                          className="admin-textarea"
                          rows={3}
                          value={itemDraft.ingredients}
                          onChange={(event) => setItemDraft((current) => ({ ...current, ingredients: event.target.value }))}
                          disabled={!itemEditing}
                          placeholder="Queso, harina, pollo..."
                        />
                      </label>

                      <label className="admin-field">
                        <span>Estado</span>
                        <select
                          className="admin-select"
                          value={itemDraft.active ? "active" : "inactive"}
                          onChange={(event) => setItemDraft((current) => ({ ...current, active: event.target.value === "active" }))}
                          disabled={!itemEditing}
                        >
                          <option value="active">Activo</option>
                          <option value="inactive">Inactivo</option>
                        </select>
                      </label>
                    </section>
                  </div>

                  <section className="admin-detail-section admin-detail-wide">
                    <div className="admin-card-head">
                      <div>
                        <p className="admin-section-kicker">Media</p>
                        <h4>Fotos, carrusel y video</h4>
                      </div>
                    </div>

                    <div className="admin-media-manager">
                      <div className="admin-media-gallery">
                        <button
                          type="button"
                          className="admin-media-card admin-media-card-compact admin-media-card-add"
                          aria-label="Subir multimedia"
                          title="Subir multimedia"
                          onClick={() => mediaInputRef.current?.click()}
                        >
                          <span className="admin-media-add-icon">+</span>
                          <span className="admin-media-add-copy">Subir archivo</span>
                        </button>
                        <input
                          ref={mediaInputRef}
                          className="admin-sr-only"
                          type="file"
                          accept="image/*,video/*"
                          multiple
                          onChange={(event) => {
                            setItemEditing(true);
                            void handleMediaSelection(event.target.files);
                            event.currentTarget.value = "";
                          }}
                        />

                        {itemDraft.media.length === 0 ? (
                          <div className="admin-empty-inline">Usa el + para subir fotos o video.</div>
                        ) : (
                          itemDraft.media.map((media) => {
                             const name = media.fileName || media.file?.name || "";
                             let ext = name.split(".").pop()?.toLowerCase() || "";
                             if (!ext) {
                               const srcWithoutQuery = media.src.split("?")[0];
                               ext = srcWithoutQuery.split(".").pop()?.toLowerCase() || "";
                             }
                             if (!ext || ext.length > 5 || ext.includes("/")) {
                               ext = media.type === "video" ? "mp4" : "jpg";
                             }
                             const mediaLabel = media.type === "video" ? "el video" : "la foto";
                             const isPendingDelete = mediaPendingDelete === media.id;

                             return (
                               <article key={media.id} className="admin-media-card admin-media-card-compact">
                                 {isPendingDelete ? (
                                   <div className="admin-media-delete-confirm">
                                     <p>¿Eliminar {mediaLabel === "el video" ? "video" : "foto"} con extensión <strong>.{ext}</strong>?</p>
                                     <div className="confirm-buttons">
                                       <button
                                         type="button"
                                         className="admin-button admin-button-danger admin-button-small"
                                         onClick={() => {
                                           removeMedia(media.id);
                                           setMediaPendingDelete(null);
                                         }}
                                       >
                                         Sí
                                       </button>
                                       <button
                                         type="button"
                                         className="admin-button admin-button-secondary admin-button-small"
                                         onClick={() => setMediaPendingDelete(null)}
                                       >
                                         No
                                       </button>
                                     </div>
                                   </div>
                                 ) : (
                                   <>
                                     <button
                                       type="button"
                                       className="admin-media-preview-button"
                                       aria-label={`Abrir vista previa`}
                                       title="Ver en grande"
                                       onClick={() => setMediaPreview(media)}
                                     >
                                       {media.type === "video" ? (
                                         <video src={media.src} muted playsInline />
                                       ) : (
                                          <img src={media.src} alt={media.alt} />
                                       )}
                                       <span className="admin-media-zoom-badge">Ver</span>
                                     </button>
                                     {itemEditing ? (
                                       <div className="admin-media-actions">
                                         <button
                                           className="admin-button admin-button-danger-icon admin-button-small"
                                           type="button"
                                           aria-label="Eliminar media"
                                           title="Eliminar media"
                                           onClick={() => setMediaPendingDelete(media.id)}
                                         >
                                           <span aria-hidden="true">✕</span>
                                         </button>
                                       </div>
                                     ) : null}
                                   </>
                                 )}
                               </article>
                             );
                           })
                        )}
                      </div>
                      {mediaPreview ? (
                        <div className="admin-media-lightbox" role="dialog" aria-modal="true" onClick={() => setMediaPreview(null)}>
                          <div className="admin-media-lightbox-panel" onClick={(event) => event.stopPropagation()}>
                            <button
                              type="button"
                              className="admin-media-lightbox-close"
                              onClick={() => setMediaPreview(null)}
                            >
                              Cerrar
                            </button>
                            <div className="admin-media-lightbox-body">
                              {mediaPreview.type === "video" ? (
                                <video controls autoPlay src={mediaPreview.src} />
                              ) : (
                                <img src={mediaPreview.src} alt={mediaPreview.alt} />
                              )}
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </section>

                  <div className="admin-modal-footer">
                    {!itemEditing ? (
                      <>
                        <button className="admin-button admin-button-edit" type="button" onClick={() => setItemEditing(true)}>
                          Editar plato
                        </button>
                        <button
                          className={`admin-button ${selectedItem?.active ? "admin-button-danger" : "admin-button-success"}`}
                          type="button"
                          onClick={() => {
                            setItemDraft((current) => ({ ...current, active: !selectedItem?.active }));
                            setItemEditing(true);
                          }}
                        >
                          {selectedItem?.active ? "Desactivar" : "Activar"}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="admin-button admin-button-cancel"
                          type="button"
                          onClick={() => {
                            setItemDialogOpen(false);
                            setItemEditing(false);
                            setMediaPendingDelete(null);
                          }}
                        >
                          Cancelar
                        </button>
                        <button
                          className="admin-button admin-button-primary"
                          type="button"
                          onClick={() => void saveItem()}
                          disabled={saving === "create-item" || saving?.startsWith("update-item-")}
                        >
                          {isPending || saving === "create-item" || saving?.startsWith("update-item-")
                            ? "Guardando..."
                            : "Guardar"}
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="admin-empty-inline">Selecciona un plato o crea uno nuevo.</div>
              )}
                </article>
              </div>
            ) : null}
          </>
        ) : (
          <>
            <article className="admin-crud-card">
              <div className="admin-crud-toolbar-wrapper">
                <div className="admin-crud-search-row">
                  <div className="search-input-wrapper">
                    {/* Buscador intuitivo con lupa */}
                    <div className="search-box">
                      <svg className="search-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <input
                        className="admin-input search-input-with-icon"
                        value={categorySearch}
                        onChange={(event) => {
                          setCategorySearch(event.target.value);
                          setCategoryPage(1);
                        }}
                        placeholder="Buscar categoría..."
                      />
                    </div>

                    {/* Botón de Filtros (sliders) */}
                    <button
                      type="button"
                      className={`admin-filter-toggle-btn-icon ${showFilters ? "active" : ""}`}
                      onClick={() => setShowFilters(!showFilters)}
                      aria-label="Filtrar categorías"
                      title="Filtros"
                    >
                      <svg className="filter-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                      </svg>
                    </button>

                    {/* Botón + circular al lado del botón de filtros */}
                    <button
                      className="admin-fab-circular"
                      type="button"
                      onClick={() => {
                        setCategoryMode("create");
                        setCategoryDraft(createCategoryDraft(undefined));
                        setSelectedCategoryId(null);
                        setCategoryEditing(true);
                        setCategoryDialogOpen(true);
                        setItemDialogOpen(false);
                      }}
                      aria-label="Nueva categoría"
                      title="Nueva categoría"
                    >
                      <span>+</span>
                    </button>
                  </div>
                </div>

                {showFilters && (
                  <div className="admin-crud-filters-expanded">
                    {/* Selector de Vista (Platos / Categorías) */}
                    <label className="admin-crud-filter">
                      <span>Ver listado de</span>
                      <select
                        className="admin-select"
                        value={activeTab}
                        onChange={(event) => {
                          const tab = event.target.value as "items" | "categories";
                          setActiveTab(tab);
                          setItemDialogOpen(false);
                          setCategoryDialogOpen(false);
                        }}
                      >
                        <option value="items">Platos</option>
                        <option value="categories">Categorías</option>
                      </select>
                    </label>

                    <label className="admin-crud-filter">
                      <span>Estado</span>
                      <select
                        className="admin-select"
                        value={categoryStatusFilter}
                        onChange={(event) => {
                          setCategoryStatusFilter(event.target.value as typeof categoryStatusFilter);
                          setCategoryPage(1);
                        }}
                      >
                        <option value="all">Todos</option>
                        <option value="active">Activas</option>
                        <option value="inactive">Inactivas</option>
                      </select>
                    </label>
                  </div>
                )}
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table desktop-only-table">
                  <thead>
                    <tr>
                      <th>Categoría</th>
                      <th>Orden</th>
                      <th>Platos</th>
                      <th>Estado</th>
                      <th>Registro</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {pagedCategories.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="admin-empty-inline">
                          No hay categorías con esos filtros.
                        </td>
                      </tr>
                    ) : (
                      pagedCategories.map((category) => (
                        <tr
                          key={category.id}
                          className={category.id === selectedCategory?.id ? "is-selected" : ""}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            setCategoryMode("list");
                            setSelectedCategoryId(category.id);
                            setCategoryDraft(createCategoryDraft(category));
                            setCategoryEditing(false);
                            setCategoryDialogOpen(true);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              setCategoryMode("list");
                              setSelectedCategoryId(category.id);
                              setCategoryDraft(createCategoryDraft(category));
                              setCategoryEditing(false);
                              setCategoryDialogOpen(true);
                            }
                          }}
                        >
                          <td>
                            <strong>{category.emoji ?? "•"} {category.name}</strong>
                            <p>{category.items.length} platos</p>
                          </td>
                          <td>{category.order}</td>
                          <td>{category.items.length}</td>
                          <td>
                            <span
                              className={`admin-status-dot ${category.active ? "is-active" : "is-inactive"}`}
                              title={category.active ? "Activa" : "Inactiva"}
                            />
                          </td>
                          <td>{formatDateTime(category.createdAt)}</td>
                          <td className="admin-row-arrow">›</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                {/* ── Vista responsiva móvil (Listado de Tarjetas para Categorías) ── */}
                <div className="admin-menu-mobile-list mobile-only-list">
                  {pagedCategories.length === 0 ? (
                    <div className="admin-empty-inline">
                      No hay categorías con esos filtros.
                    </div>
                  ) : (
                    pagedCategories.map((category) => (
                      <div
                        key={category.id}
                        className={`admin-mobile-card ${category.id === selectedCategory?.id ? "is-selected" : ""}`}
                        role="button"
                        onClick={() => {
                          setCategoryMode("list");
                          setSelectedCategoryId(category.id);
                          setCategoryDraft(createCategoryDraft(category));
                          setCategoryEditing(false);
                          setCategoryDialogOpen(true);
                        }}
                      >
                        <div className="mobile-card-row-content">
                          <div className="mobile-card-main-info">
                            <div className="mobile-card-name-line">
                              <strong className="mobile-card-name">
                                {category.emoji ?? "•"} {category.name}
                              </strong>
                              <span
                                className={`admin-status-dot ${category.active ? "is-active" : "is-inactive"}`}
                                title={category.active ? "Activa" : "Inactiva"}
                              />
                            </div>
                            <div className="mobile-card-sub-line">
                              <span className="mobile-card-category">{category.items.length} platos</span>
                              <span className="mobile-card-divider">•</span>
                              <span className="mobile-card-category">Prioridad: {category.order}</span>
                            </div>
                          </div>
                          <span className="mobile-card-arrow-container">
                            <span className="mobile-card-arrow">›</span>
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="admin-table-footer">
                <p>
                  Mostrando {filteredCategories.length === 0 ? 0 : (safeCategoryPage - 1) * categoryPageSize + 1} a{" "}
                  {Math.min(safeCategoryPage * categoryPageSize, filteredCategories.length)} de {filteredCategories.length} registros
                </p>

                <div className="admin-pagination">
                  <label className="admin-pagination-size">
                    <span>Mostrar:</span>
                    <select
                      className="admin-select"
                      value={categoryPageSize}
                      onChange={(event) => {
                        setCategoryPageSize(Number(event.target.value));
                        setCategoryPage(1);
                      }}
                    >
                      {pageSizes.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="admin-pagination-buttons">
                    <button
                      className="admin-button admin-button-secondary admin-button-small"
                      type="button"
                      onClick={() => setCategoryPage((current) => Math.max(1, current - 1))}
                      disabled={safeCategoryPage <= 1}
                    >
                      ‹
                    </button>
                    <span className="admin-pagination-current">
                      {safeCategoryPage} / {categoryTotalPages}
                    </span>
                    <button
                      className="admin-button admin-button-secondary admin-button-small"
                      type="button"
                      onClick={() => setCategoryPage((current) => Math.min(categoryTotalPages, current + 1))}
                      disabled={safeCategoryPage >= categoryTotalPages}
                    >
                      ›
                    </button>
                  </div>
                </div>
              </div>
            </article>

            {categoryDialogOpen ? (
              <div className="admin-modal-backdrop" role="presentation" onClick={() => setCategoryDialogOpen(false)}>
                <article
                  className="admin-modal"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="menu-category-modal-title"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="admin-card-head">
                    <div>
                      <p className="admin-section-kicker">{categoryMode === "create" ? "Nueva categoría" : "Detalle"}</p>
                      <h3 id="menu-category-modal-title">
                        {categoryMode === "create"
                          ? (categoryDraft.name ? `Crear categoría: ${categoryDraft.name}` : "Crear categoría")
                          : (categoryDraft.name || selectedCategory?.name || "Selecciona una categoría")}
                      </h3>
                      <p className="admin-paragraph">Completa la información de la categoría abajo.</p>
                    </div>
                    <div className="admin-detail-actions">
                      <button
                        className="admin-button admin-button-secondary"
                        type="button"
                        onClick={() => {
                          setCategoryDialogOpen(false);
                          setCategoryEditing(false);
                        }}
                      >
                        Cerrar
                      </button>
                    </div>
                  </div>

                  {selectedCategory || categoryMode === "create" ? (
                    <>
                  <div className="admin-detail-grid">
                    <section className="admin-detail-section">
                      <div className="admin-card-head">
                        <div>
                          <p className="admin-section-kicker">Información general</p>
                          <h4>Datos de categoría</h4>
                        </div>
                      </div>

                      <label className="admin-field">
                        <span>Nombre</span>
                        <input
                          className="admin-input"
                          value={categoryDraft.name}
                          onChange={(event) => setCategoryDraft((current) => ({ ...current, name: event.target.value }))}
                          disabled={!categoryEditing}
                        />
                      </label>

                      <div className="admin-field-grid">
                        <label className="admin-field">
                          <span>Emoji</span>
                          <input
                            className="admin-input"
                            value={categoryDraft.emoji}
                            onChange={(event) => setCategoryDraft((current) => ({ ...current, emoji: event.target.value }))}
                            disabled={!categoryEditing}
                          />
                        </label>

                        <label className="admin-field">
                          <span>Orden</span>
                          <input
                            className="admin-input"
                            type="number"
                            value={categoryDraft.order}
                            onChange={(event) => setCategoryDraft((current) => ({ ...current, order: event.target.value }))}
                            disabled={!categoryEditing}
                          />
                        </label>
                      </div>

                      <label className="admin-field">
                        <span>Estado</span>
                        <select
                          className="admin-select"
                          value={categoryDraft.active ? "active" : "inactive"}
                          onChange={(event) => setCategoryDraft((current) => ({ ...current, active: event.target.value === "active" }))}
                          disabled={!categoryEditing}
                        >
                          <option value="active">Activa</option>
                          <option value="inactive">Inactiva</option>
                        </select>
                      </label>
                    </section>

                    <section className="admin-detail-section">
                      <div className="admin-card-head">
                        <div>
                          <p className="admin-section-kicker">Resumen</p>
                          <h4>Contexto</h4>
                        </div>
                      </div>

                      <dl className="admin-detail-summary">
                        <div>
                          <dt>Platos</dt>
                          <dd>{selectedCategory?.items.length ?? 0}</dd>
                        </div>
                        <div>
                          <dt>Estado</dt>
                          <dd>{categoryDraft.active ? "Activa" : "Inactiva"}</dd>
                        </div>
                      </dl>
                    </section>
                  </div>

                  <div className="admin-modal-footer">
                    {!categoryEditing ? (
                      <>
                        <button className="admin-button admin-button-edit" type="button" onClick={() => setCategoryEditing(true)}>
                          Editar categoría
                        </button>
                        <button
                          className={`admin-button ${selectedCategory?.active ? "admin-button-danger" : "admin-button-success"}`}
                          type="button"
                          onClick={() => {
                            setCategoryDraft((current) => ({ ...current, active: !selectedCategory?.active }));
                            setCategoryEditing(true);
                          }}
                        >
                          {selectedCategory?.active ? "Desactivar" : "Activar"}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="admin-button admin-button-cancel"
                          type="button"
                          onClick={() => {
                            setCategoryDialogOpen(false);
                            setCategoryEditing(false);
                          }}
                        >
                          Cancelar
                        </button>
                        <button
                          className="admin-button admin-button-primary"
                          type="button"
                          onClick={() => void saveCategory()}
                          disabled={saving === "create-category" || saving?.startsWith("update-category-")}
                        >
                          {isPending || saving === "create-category" || saving?.startsWith("update-category-")
                            ? "Guardando..."
                            : "Guardar cambios"}
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="admin-empty-inline">Selecciona una categoría o crea una nueva.</div>
              )}
                </article>
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
