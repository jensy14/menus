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
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(value);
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
        <div className="admin-section-head admin-section-head-compact">
          <div>
            <p className="admin-section-kicker">Menú</p>
            <h2>Categorías y platos</h2>
            <p className="admin-paragraph">Listado profesional con búsqueda, filtros, navegación por fila y detalle editable.</p>
          </div>

          <div className="admin-tab-switcher">
            <button
              className={`admin-button ${activeTab === "items" ? "admin-button-primary" : "admin-button-secondary"}`}
              type="button"
              onClick={() => {
                setActiveTab("items");
                setItemDialogOpen(false);
                setCategoryDialogOpen(false);
              }}
            >
              Platos
            </button>
            <button
              className={`admin-button ${activeTab === "categories" ? "admin-button-primary" : "admin-button-secondary"}`}
              type="button"
              onClick={() => {
                setActiveTab("categories");
                setItemDialogOpen(false);
                setCategoryDialogOpen(false);
              }}
            >
              Categorías
            </button>
          </div>

          <button
            className="admin-fab"
            type="button"
            onClick={() => {
              if (activeTab === "items") {
                setItemMode("create");
                setItemDraft(createItemDraft(undefined, categories[0]?.id));
                setSelectedItemId(null);
                setItemEditing(true);
                setItemDialogOpen(true);
                setCategoryDialogOpen(false);
              } else {
                setCategoryMode("create");
                setCategoryDraft(createCategoryDraft(undefined));
                setSelectedCategoryId(null);
                setCategoryEditing(true);
                setCategoryDialogOpen(true);
                setItemDialogOpen(false);
              }
            }}
          >
            <span>+</span>
            {activeTab === "items" ? "Nuevo plato" : "Nueva categoría"}
          </button>
        </div>

        <div className="admin-summary-grid admin-summary-grid-tight">
          <article className="admin-summary-card">
            <span>Categorías</span>
            <strong>{summary.categories}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Platos</span>
            <strong>{summary.items}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Likes</span>
            <strong>{summary.likes}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Activos</span>
            <strong>{summary.activeItems}</strong>
          </article>
        </div>
      </section>

      <section className="admin-crud-grid admin-crud-grid-single">
        {activeTab === "items" ? (
          <>
            <article className="admin-crud-card">
              <div className="admin-crud-toolbar">
                <label className="admin-crud-search">
                  <span>Buscar</span>
                  <input
                    className="admin-input"
                    value={itemSearch}
                    onChange={(event) => {
                      setItemSearch(event.target.value);
                      setItemPage(1);
                    }}
                    placeholder="Buscar por nombre o descripción"
                  />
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

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Plato</th>
                      <th>Categoría</th>
                      <th>Precio</th>
                      <th>Oferta</th>
                      <th>Likes</th>
                      <th>Pedidos</th>
                      <th>Orden</th>
                      <th>Destacado</th>
                      <th>Estado</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {pagedItems.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="admin-empty-inline">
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
                            <p>{item.description}</p>
                          </td>
                          <td>{item.categoryName}</td>
                          <td>{formatMoney(item.price)}</td>
                          <td>{item.offerPrice ? `${formatMoney(item.offerPrice)} · ${item.offerLabel ?? "Oferta"}` : "—"}</td>
                          <td>{item.likes}</td>
                          <td>{item.ordersCount}</td>
                          <td>{item.sortOrder}</td>
                          <td>{item.featured ? "Sí" : "No"}</td>
                          <td>
                            <span className={`admin-status-chip ${item.active ? "is-success" : "is-muted"}`}>
                              {item.active ? "Activo" : "Inactivo"}
                            </span>
                          </td>
                          <td className="admin-row-arrow">›</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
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
                  aria-labelledby="menu-item-modal-title"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="admin-card-head">
                    <div>
                      <p className="admin-section-kicker">{itemMode === "create" ? "Nuevo plato" : "Detalle"}</p>
                      <h3 id="menu-item-modal-title">
                        {itemMode === "create" ? "Crear plato" : selectedItem?.name ?? "Selecciona un plato"}
                      </h3>
                      <p className="admin-paragraph">Las acciones viven aquí, no en la tabla.</p>
                    </div>
                    <div className="admin-detail-actions">
                      <button
                        className="admin-button admin-button-secondary"
                        type="button"
                        onClick={() => {
                          setItemDialogOpen(false);
                          setItemEditing(false);
                        }}
                      >
                        Cerrar
                      </button>
                    </div>
                  </div>

                  {selectedItem || itemMode === "create" ? (
                <>
                  <div className="admin-detail-hero">
                    <div className="admin-avatar admin-avatar-large">{getInitials(itemDraft.name || selectedItem?.name || "P")}</div>
                      <div>
                        <strong>{itemDraft.name || selectedItem?.name || "Nuevo plato"}</strong>
                        <p>{itemDraft.categoryId ? categories.find((category) => category.id === itemDraft.categoryId)?.name : "Sin categoría"}</p>
                        <p>{selectedItem ? `Creado ${formatDateTime(itemCreatedAt)}` : "Borrador nuevo"}</p>
                      </div>
                    <div className="admin-detail-actions">
                      {!itemEditing ? (
                        <>
                          <button className="admin-button admin-button-secondary" type="button" onClick={() => setItemEditing(true)}>
                            Guardar
                          </button>
                          <button
                            className="admin-button admin-button-danger-icon"
                            type="button"
                            aria-label={selectedItem?.active ? "Anular" : "Activar"}
                            title={selectedItem?.active ? "Anular" : "Activar"}
                            onClick={() => {
                              setItemDraft((current) => ({ ...current, active: !selectedItem?.active }));
                              setItemEditing(true);
                            }}
                          >
                            <span aria-hidden="true">🗑</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="admin-button admin-button-secondary"
                            type="button"
                            onClick={() => {
                              if (itemMode === "create") {
                                setItemDraft(createItemDraft(undefined, categories[0]?.id));
                              } else if (selectedItem) {
                                setItemDraft(createItemDraft(selectedItem, selectedItem.categoryId));
                                setItemEditing(false);
                              }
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
                              : "Guardar cambios"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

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

                      <label className="admin-field">
                        <span>Descripción corta</span>
                        <textarea
                          className="admin-textarea"
                          rows={5}
                          value={itemDraft.description}
                          onChange={(event) => setItemDraft((current) => ({ ...current, description: event.target.value }))}
                          disabled={!itemEditing}
                        />
                      </label>

                      <label className="admin-field">
                        <span>Descripción larga</span>
                        <textarea
                          className="admin-textarea"
                          rows={5}
                          value={itemDraft.descriptionLong}
                          onChange={(event) => setItemDraft((current) => ({ ...current, descriptionLong: event.target.value }))}
                          disabled={!itemEditing}
                        />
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
                          <span>ETA min</span>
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

                      <div className="admin-field-grid">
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
                          <span>Calorías</span>
                          <input
                            className="admin-input"
                            type="number"
                            value={itemDraft.calories}
                            onChange={(event) => setItemDraft((current) => ({ ...current, calories: event.target.value }))}
                            disabled={!itemEditing}
                            placeholder="Opcional"
                          />
                        </label>
                      </div>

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
                        <span>Alérgenos</span>
                        <textarea
                          className="admin-textarea"
                          rows={3}
                          value={itemDraft.allergens}
                          onChange={(event) => setItemDraft((current) => ({ ...current, allergens: event.target.value }))}
                          disabled={!itemEditing}
                          placeholder="Gluten, lácteos..."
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
                          aria-label="Agregar fotos o video"
                          title="Agregar fotos o video"
                          onClick={() => mediaInputRef.current?.click()}
                        >
                          <span className="admin-media-add-icon">+</span>
                          <span className="admin-media-add-copy">
                            <strong>Agregar media</strong>
                            <span>Fotos o video</span>
                          </span>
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
                          <div className="admin-empty-inline">Usa el + para subir fotos o video y construir el detalle del plato.</div>
                        ) : (
                          itemDraft.media.map((media) => (
                            <article key={media.id} className="admin-media-card admin-media-card-compact">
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
                                    onClick={() => removeMedia(media.id)}
                                  >
                                    <span aria-hidden="true">🗑</span>
                                  </button>
                                </div>
                              ) : null}
                            </article>
                          ))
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

                  <section className="admin-detail-history">
                    <div className="admin-card-head">
                      <div>
                        <p className="admin-section-kicker">Historial</p>
                        <h4>Auditoría visual</h4>
                      </div>
                    </div>
                    <div className="admin-timeline">
                      {[
                        {
                          label: "Actualizado",
                          timestamp: itemUpdatedAt,
                          user: currentUserName
                        },
                        {
                          label: "Creado",
                          timestamp: itemCreatedAt,
                          user: currentUserName
                        }
                      ]
                        .sort((left, right) => new Date(right.timestamp ?? 0).getTime() - new Date(left.timestamp ?? 0).getTime())
                        .map((entry) => (
                          <article key={`${entry.label}-${entry.timestamp ?? "na"}`}>
                            <strong>{entry.label}</strong>
                            <p>{entry.timestamp ? formatDateTime(entry.timestamp) : "Pendiente"}</p>
                            <span>{entry.user}</span>
                          </article>
                        ))}
                    </div>
                  </section>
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
              <div className="admin-crud-toolbar">
                <label className="admin-crud-search">
                  <span>Buscar</span>
                  <input
                    className="admin-input"
                    value={categorySearch}
                    onChange={(event) => {
                      setCategorySearch(event.target.value);
                      setCategoryPage(1);
                    }}
                    placeholder="Buscar categoría"
                  />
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

              <div className="admin-table-wrap">
                <table className="admin-table">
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
                            <span className={`admin-status-chip ${category.active ? "is-success" : "is-muted"}`}>
                              {category.active ? "Activa" : "Inactiva"}
                            </span>
                          </td>
                          <td>{formatDateTime(category.createdAt)}</td>
                          <td className="admin-row-arrow">›</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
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
                        {categoryMode === "create" ? "Crear categoría" : selectedCategory?.name ?? "Selecciona una categoría"}
                      </h3>
                      <p className="admin-paragraph">Gestiona la estructura visual del menú desde aquí.</p>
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
                      <button
                        className="admin-fab admin-fab-inline"
                        type="button"
                        onClick={() => {
                          setCategoryMode("create");
                          setCategoryDraft(createCategoryDraft(undefined));
                          setSelectedCategoryId(null);
                          setCategoryEditing(true);
                        }}
                      >
                        <span>+</span>
                        Nueva categoría
                      </button>
                    </div>
                  </div>

                  {selectedCategory || categoryMode === "create" ? (
                <>
                  <div className="admin-detail-hero">
                    <div className="admin-avatar admin-avatar-large">{getInitials(categoryDraft.name || selectedCategory?.name || "C")}</div>
                    <div>
                      <strong>{categoryDraft.name || selectedCategory?.name || "Nueva categoría"}</strong>
                      <p>{categoryDraft.emoji || selectedCategory?.emoji || "•"}</p>
                      <p>{selectedCategory ? `Creada ${formatDateTime(selectedCategory.createdAt)}` : "Borrador nuevo"}</p>
                    </div>
                    <div className="admin-detail-actions">
                      {!categoryEditing ? (
                        <>
                          <button className="admin-button admin-button-secondary" type="button" onClick={() => setCategoryEditing(true)}>
                            Guardar
                          </button>
                          <button
                            className="admin-button admin-button-danger-icon"
                            type="button"
                            aria-label={selectedCategory?.active ? "Anular" : "Activar"}
                            title={selectedCategory?.active ? "Anular" : "Activar"}
                            onClick={() => {
                              setCategoryDraft((current) => ({ ...current, active: !selectedCategory?.active }));
                              setCategoryEditing(true);
                            }}
                          >
                            <span aria-hidden="true">🗑</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="admin-button admin-button-secondary"
                            type="button"
                            onClick={() => {
                              if (categoryMode === "create") {
                                setCategoryDraft(createCategoryDraft(undefined));
                              } else if (selectedCategory) {
                                setCategoryDraft(createCategoryDraft(selectedCategory));
                                setCategoryEditing(false);
                              }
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
                  </div>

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
                        <div>
                          <dt>Creada</dt>
                          <dd>{selectedCategory ? formatDateTime(selectedCategory.createdAt) : "Pendiente"}</dd>
                        </div>
                        <div>
                          <dt>Actualizada</dt>
                          <dd>{selectedCategory ? formatDateTime(selectedCategory.updatedAt) : "Pendiente"}</dd>
                        </div>
                      </dl>
                    </section>
                  </div>

                  <section className="admin-detail-history">
                    <div className="admin-card-head">
                      <div>
                        <p className="admin-section-kicker">Historial</p>
                        <h4>Auditoría visual</h4>
                      </div>
                    </div>
                    <div className="admin-timeline">
                      <article>
                        <strong>Creado</strong>
                        <p>{selectedCategory ? formatDateTime(selectedCategory.createdAt) : "Pendiente"}</p>
                      </article>
                      <article>
                        <strong>Actualizado</strong>
                        <p>{selectedCategory ? formatDateTime(selectedCategory.updatedAt) : "Pendiente"}</p>
                      </article>
                    </div>
                  </section>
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
