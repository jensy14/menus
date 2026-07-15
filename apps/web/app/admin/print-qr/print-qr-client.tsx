"use client";

import { useEffect, useState } from "react";

type PrintQrClientProps = {
  code: string;
  label: string;
  venue: string;
};

export function PrintQrClient({ code, label, venue }: PrintQrClientProps) {
  const [svgContent, setSvgContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [origin, setOrigin] = useState("");
  const qrUrl = `/api/backend/v1/admin/qr/${encodeURIComponent(code)}`;

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    fetch(qrUrl)
      .then((res) => {
        if (!res.ok) throw new Error("No se pudo generar el QR");
        return res.text();
      })
      .then((svg) => {
        setSvgContent(svg);
        setLoading(false);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Error al cargar el QR");
        setLoading(false);
      });
  }, [qrUrl]);

  return (
    <main className="print-qr-shell">
      <div className="print-qr-card" id="qr-print-area">
        <div className="print-qr-venue">{venue}</div>

        <div className="print-qr-code">
          {loading && <div className="print-qr-loading">Generando QR...</div>}
          {error && <div className="print-qr-error">{error}</div>}
          {svgContent && !loading && (
            // SVG del servidor — seguro porque es generado internamente por qrcode
            // eslint-disable-next-line react/no-danger
            <div dangerouslySetInnerHTML={{ __html: svgContent }} />
          )}
        </div>

        {/* Temporary URL link for testing - hidden in print */}
        {origin && (
          <div className="print-qr-target-link no-print" style={{ marginTop: "12px", fontSize: "0.85rem", textAlign: "center" }}>
            <a
              href={`${origin}/menu/${code}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#2563eb", textDecoration: "underline", wordBreak: "break-all", fontWeight: 500 }}
            >
              Ir al menú en el navegador ({code})
            </a>
          </div>
        )}

        <div className="print-qr-label">{label}</div>
        <div className="print-qr-hint">Escanea para ver el menú y ordenar</div>
      </div>

      <div className="print-qr-actions no-print">
        <button
          type="button"
          className="print-qr-btn print-qr-btn--primary"
          onClick={() => window.print()}
          disabled={loading || !!error}
        >
          🖨 Imprimir QR
        </button>
        <button
          type="button"
          className="print-qr-btn print-qr-btn--secondary"
          onClick={() => window.history.back()}
        >
          ← Volver
        </button>
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-qr-shell { padding: 0; background: white; }
          .print-qr-card { box-shadow: none; border: 1px solid #ddd; }
        }
      `}</style>
    </main>
  );
}
