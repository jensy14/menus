"use client";

import { useRouter } from "next/navigation";

export function AdminRefreshButton() {
  const router = useRouter();

  return (
    <button className="admin-button admin-button-secondary" type="button" onClick={() => router.refresh()}>
      Actualizar
    </button>
  );
}
