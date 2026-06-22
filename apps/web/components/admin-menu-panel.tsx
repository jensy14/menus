"use client";

import { useEffect, useState, useTransition } from "react";
import type { AdminMenuCategory } from "../lib/api";
import {
  createAdminMenuCategory,
  createAdminMenuItem,
  updateAdminMenuItem
} from "../lib/api";

type AdminMenuPanelProps = {
  venueId: string;
  menu: AdminMenuCategory[];
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(value);
}

export function AdminMenuPanel({ venueId, menu }: AdminMenuPanelProps) {
  const categories = menu ?? [];
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState("Gestiona categorías, platos y estados.");
  const [saving, setSaving] = useState<string | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    emoji: "🍽️",
    order: String(categories.length + 1)
  });
  const [itemForm, setItemForm] = useState({
    categoryId: categories[0]?.id ?? "",
    name: "",
    description: "",
    price: "8.50",
    etaMinutes: "10",
    mediaType: "image",
    mediaSrc: "/botana/empanadas-queso.webp",
    mediaAlt: "Foto del plato"
  });

  useEffect(() => {
    if (!itemForm.categoryId && categories[0]?.id) {
      setItemForm((current) => ({ ...current, categoryId: categories[0].id }));
    }
  }, [categories, itemForm.categoryId]);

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

  return (
    <div className="admin-content">
      <section className="admin-section">
        <div className="admin-section-head">
          <div>
            <p className="admin-section-kicker">Menú</p>
            <h2>Categorías y platos</h2>
          </div>
          <span className="admin-status-chip">{toast}</span>
        </div>

        <div className="admin-summary-grid admin-summary-grid-tight">
          <article className="admin-summary-card">
            <span>Categorías</span>
            <strong>{categories.length}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Platos</span>
            <strong>{categories.reduce((sum, category) => sum + category.items.length, 0)}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Likes</span>
            <strong>{categories.reduce((sum, category) => sum + category.items.reduce((acc, item) => acc + item.likes, 0), 0)}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Estado</span>
            <strong>Operativo</strong>
          </article>
        </div>
      </section>

      <section className="admin-dual-grid">
        <article className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-section-kicker">Catálogo</p>
              <h3>Categorías publicadas</h3>
            </div>
            <span className="admin-mini-chip">{categories.length} listas</span>
          </div>

          <div className="admin-stack">
            {categories.length === 0 ? (
              <div className="admin-empty">Todavía no hay categorías cargadas.</div>
            ) : (
              categories.map((category) => (
                <article key={category.id} className="admin-list-card">
                  <div className="admin-list-card-head">
                    <div>
                      <strong>
                        {category.emoji ?? "•"} {category.name}
                      </strong>
                      <p>{category.active ? "Activa" : "Inactiva"}</p>
                    </div>
                    <span className="admin-mini-chip">{category.items.length} platos</span>
                  </div>

                  <ul className="admin-list">
                    {category.items.length === 0 ? (
                      <li className="admin-empty-inline">Sin platos en esta categoría.</li>
                    ) : (
                      category.items.map((item) => (
                        <li key={item.id} className="admin-list-item">
                          <div>
                            <strong>{item.name}</strong>
                            <p>{formatMoney(item.price)} · {item.likes} likes · {item.ordersCount} pedidos</p>
                          </div>
                          <button
                            className="admin-button admin-button-secondary admin-button-small"
                            type="button"
                            onClick={() =>
                              void runAction(
                                `toggle-${item.id}`,
                                () => updateAdminMenuItem(item.id, { active: !item.active }),
                                item.active ? "Plato desactivado" : "Plato activado"
                              )
                            }
                            disabled={saving === `toggle-${item.id}`}
                          >
                            {item.active ? "Desactivar" : "Activar"}
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                </article>
              ))
            )}
          </div>
        </article>

        <div className="admin-stack">
          <form
            className="admin-card admin-form"
            onSubmit={(event) => {
              event.preventDefault();

              void runAction(
                "create-category",
                () =>
                  createAdminMenuCategory({
                    venueId,
                    name: categoryForm.name,
                    emoji: categoryForm.emoji,
                    order: Number(categoryForm.order)
                  }),
                "Categoría creada"
              );
            }}
          >
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">Nueva categoría</p>
                <h3>Organiza el menú</h3>
              </div>
            </div>

            <label className="admin-field">
              <span>Nombre</span>
              <input
                className="admin-input"
                value={categoryForm.name}
                onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Clásicas"
                required
              />
            </label>

            <div className="admin-field-grid">
              <label className="admin-field">
                <span>Emoji</span>
                <input
                  className="admin-input"
                  value={categoryForm.emoji}
                  onChange={(event) => setCategoryForm((current) => ({ ...current, emoji: event.target.value }))}
                  maxLength={2}
                />
              </label>

              <label className="admin-field">
                <span>Orden</span>
                <input
                  className="admin-input"
                  type="number"
                  value={categoryForm.order}
                  onChange={(event) => setCategoryForm((current) => ({ ...current, order: event.target.value }))}
                  min={0}
                />
              </label>
            </div>

            <button className="admin-button admin-button-primary" type="submit" disabled={saving === "create-category"}>
              {saving === "create-category" ? "Guardando..." : "Crear categoría"}
            </button>
          </form>

          <form
            className="admin-card admin-form"
            onSubmit={(event) => {
              event.preventDefault();

              if (!itemForm.categoryId) {
                return;
              }

              void runAction(
                "create-item",
                () =>
                  createAdminMenuItem({
                    venueId,
                    categoryId: itemForm.categoryId,
                    name: itemForm.name,
                    description: itemForm.description,
                    price: Number(itemForm.price),
                    etaMinutes: Number(itemForm.etaMinutes),
                    media: itemForm.mediaSrc
                      ? [
                          {
                            type: itemForm.mediaType,
                            src: itemForm.mediaSrc,
                            alt: itemForm.mediaAlt
                          }
                        ]
                      : undefined
                  }),
                "Plato creado"
              );
            }}
          >
            <div className="admin-card-head">
              <div>
                <p className="admin-section-kicker">Nuevo plato</p>
                <h3>Publica contenido</h3>
              </div>
            </div>

            <label className="admin-field">
              <span>Categoría</span>
              <select
                className="admin-select"
                value={itemForm.categoryId}
                onChange={(event) => setItemForm((current) => ({ ...current, categoryId: event.target.value }))}
                required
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
              <span>Nombre</span>
              <input
                className="admin-input"
                value={itemForm.name}
                onChange={(event) => setItemForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Empanada de Queso Fundido"
                required
              />
            </label>

            <label className="admin-field">
              <span>Descripción</span>
              <textarea
                className="admin-textarea"
                rows={4}
                value={itemForm.description}
                onChange={(event) => setItemForm((current) => ({ ...current, description: event.target.value }))}
                placeholder="Crujiente por fuera, suave por dentro..."
                required
              />
            </label>

            <div className="admin-field-grid">
              <label className="admin-field">
                <span>Precio</span>
                <input
                  className="admin-input"
                  type="number"
                  step="0.01"
                  value={itemForm.price}
                  onChange={(event) => setItemForm((current) => ({ ...current, price: event.target.value }))}
                  required
                />
              </label>

              <label className="admin-field">
                <span>ETA min</span>
                <input
                  className="admin-input"
                  type="number"
                  value={itemForm.etaMinutes}
                  onChange={(event) => setItemForm((current) => ({ ...current, etaMinutes: event.target.value }))}
                  required
                />
              </label>
            </div>

            <div className="admin-field-grid">
              <label className="admin-field">
                <span>Tipo media</span>
                <select
                  className="admin-select"
                  value={itemForm.mediaType}
                  onChange={(event) => setItemForm((current) => ({ ...current, mediaType: event.target.value }))}
                >
                  <option value="image">Imagen</option>
                  <option value="video">Video</option>
                </select>
              </label>

              <label className="admin-field">
                <span>URL media</span>
                <input
                  className="admin-input"
                  value={itemForm.mediaSrc}
                  onChange={(event) => setItemForm((current) => ({ ...current, mediaSrc: event.target.value }))}
                  placeholder="/botana/empanadas-queso.webp"
                />
              </label>
            </div>

            <label className="admin-field">
              <span>Texto alternativo</span>
              <input
                className="admin-input"
                value={itemForm.mediaAlt}
                onChange={(event) => setItemForm((current) => ({ ...current, mediaAlt: event.target.value }))}
                placeholder="Foto del plato"
              />
            </label>

            <button className="admin-button admin-button-primary" type="submit" disabled={saving === "create-item"}>
              {saving === "create-item" ? "Guardando..." : "Crear plato"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
