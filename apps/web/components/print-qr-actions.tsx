"use client";

export function PrintQrActions() {
  return (
    <div className="print-qr-actions no-print">
      <button className="admin-button admin-button-primary" type="button" onClick={() => window.print()}>
        Imprimir
      </button>
      <a className="admin-button admin-button-secondary" href="/admin/spaces">
        Volver a mesas
      </a>
    </div>
  );
}
