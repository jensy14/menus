"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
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
  price: string;
  etaMinutes: string;
  mediaType: string;
  mediaSrc: string;
  mediaAlt: string;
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
    return {
      categoryId: item.categoryId,
      name: item.name,
      description: item.description,
      price: item.price.toFixed(2),
      etaMinutes: String(item.etaMinutes),
      mediaType: "image",
      mediaSrc: "/botana/empanadas-queso.webp",
      mediaAlt: "Foto del plato",
      active: item.active
    };
  }

  return {
    categoryId: categoryId ?? "",
    name: "",
    description: "",
    price: "8.50",
    etaMinutes: "10",
    mediaType: "image",
    mediaSrc: "/botana/empanadas-queso.webp",
    mediaAlt: "Foto del plato",
    active: true
  };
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

export function AdminMenuPanel({ venueId, menu }: AdminMenuPanelProps) {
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
  const [toast, setToast] = useState("Gestiona categorías, platos y estados.");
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
      setItemEditing(false);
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

  async function runAction(action: string, task: () => Promise<unknown>, successMessage: string) {
    setSaving(action);
    setToast("Guardando cambios...");

    try {
      await task();
      setToast(successMessage);
      startTransition(() => {
        window.location.reload();
      });
    } catch (error) {
      setToast(error instanceof Error ? error.message : "No se pudo completar la acción");
    } finally {
      setSaving(null);
    }
  }

  async function saveItem() {
    if (itemMode === "create") {
      await runAction(
        "create-item",
        () =>
          createAdminMenuItem({
            venueId,
            categoryId: itemDraft.categoryId,
            name: itemDraft.name,
            description: itemDraft.description,
            price: Number(itemDraft.price),
            etaMinutes: Number(itemDraft.etaMinutes),
            media: itemDraft.mediaSrc
              ? [
                  {
                    type: itemDraft.mediaType,
                    src: itemDraft.mediaSrc,
                    alt: itemDraft.mediaAlt
                  }
                ]
              : undefined
          }),
        "Plato creado"
      );
      return;
    }

    if (!selectedItem) {
      return;
    }

    await runAction(
      `update-item-${selectedItem.id}`,
      () =>
        updateAdminMenuItem(selectedItem.id, {
          name: itemDraft.name,
          description: itemDraft.description,
          price: Number(itemDraft.price),
          etaMinutes: Number(itemDraft.etaMinutes),
          active: itemDraft.active,
          categoryId: itemDraft.categoryId
        }),
      "Plato actualizado"
    );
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
        "Categoría creada"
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
      "Categoría actualizada"
    );
  }

  const summary = {
    categories: categories.length,
    items: items.length,
    likes: items.reduce((sum, item) => sum + item.likes, 0),
    activeItems: items.filter((item) => item.active).length
  };

  return (
    <div className="admin-content">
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
                      <th>Likes</th>
                      <th>Pedidos</th>
                      <th>Estado</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {pagedItems.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="admin-empty-inline">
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
                            setItemEditing(false);
                            setItemDialogOpen(true);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              setActiveTab("items");
                              setItemMode("list");
                              setSelectedItemId(item.id);
                              setItemDraft(createItemDraft(item, item.categoryId));
                              setItemEditing(false);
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
                          <td>{item.likes}</td>
                          <td>{item.ordersCount}</td>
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
                      <button
                        className="admin-fab admin-fab-inline"
                        type="button"
                        onClick={() => {
                          setItemMode("create");
                          setItemDraft(createItemDraft(undefined, categories[0]?.id));
                          setSelectedItemId(null);
                          setItemEditing(true);
                        }}
                      >
                        <span>+</span>
                        Nuevo plato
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
                      <p>{selectedItem ? `Creado ${formatDateTime(selectedItem.createdAt)}` : "Borrador nuevo"}</p>
                    </div>
                    <div className="admin-detail-actions">
                      {!itemEditing ? (
                        <>
                          <button className="admin-button admin-button-secondary" type="button" onClick={() => setItemEditing(true)}>
                            Editar
                          </button>
                          <button
                            className="admin-button admin-button-ghost"
                            type="button"
                            onClick={() => {
                              setItemDraft((current) => ({ ...current, active: !selectedItem?.active }));
                              setItemEditing(true);
                            }}
                          >
                            {selectedItem?.active ? "Anular" : "Activar"}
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
                        <span>Descripción</span>
                        <textarea
                          className="admin-textarea"
                          rows={5}
                          value={itemDraft.description}
                          onChange={(event) => setItemDraft((current) => ({ ...current, description: event.target.value }))}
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
                          <span>ETA min</span>
                          <input
                            className="admin-input"
                            type="number"
                            value={itemDraft.etaMinutes}
                            onChange={(event) => setItemDraft((current) => ({ ...current, etaMinutes: event.target.value }))}
                            disabled={!itemEditing}
                          />
                        </label>
                      </div>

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

                      <label className="admin-field">
                        <span>Media principal</span>
                        <input
                          className="admin-input"
                          value={itemDraft.mediaSrc}
                          onChange={(event) => setItemDraft((current) => ({ ...current, mediaSrc: event.target.value }))}
                          disabled={!itemEditing}
                        />
                      </label>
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
                        <p>{selectedItem ? formatDateTime(selectedItem.createdAt) : "Pendiente"}</p>
                      </article>
                      <article>
                        <strong>Actualizado</strong>
                        <p>{selectedItem ? formatDateTime(selectedItem.updatedAt) : "Pendiente"}</p>
                      </article>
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
                            Editar
                          </button>
                          <button
                            className="admin-button admin-button-ghost"
                            type="button"
                            onClick={() => {
                              setCategoryDraft((current) => ({ ...current, active: !selectedCategory?.active }));
                              setCategoryEditing(true);
                            }}
                          >
                            {selectedCategory?.active ? "Anular" : "Activar"}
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
