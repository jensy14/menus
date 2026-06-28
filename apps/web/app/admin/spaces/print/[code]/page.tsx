import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getQrLookup } from "../../../../../lib/api";
import { PrintQrActions } from "../../../../../components/print-qr-actions";

type PageProps = {
  params: Promise<{
    code: string;
  }>;
};

function getBaseUrl(headerList: Awaited<ReturnType<typeof headers>>) {
  const forwardedProto = headerList.get("x-forwarded-proto");
  const forwardedHost = headerList.get("x-forwarded-host");
  const host = forwardedHost ?? headerList.get("host") ?? "localhost:3000";
  const proto = forwardedProto ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");

  return `${proto}://${host}`;
}

export default async function PrintTableQrPage({ params }: PageProps) {
  const { code } = await params;
  const qr = await getQrLookup(code).catch(() => null);

  if (!qr) {
    notFound();
  }

  const headerList = await headers();
  const baseUrl = getBaseUrl(headerList);
  const qrImage = await QRCode.toDataURL(`${baseUrl}/menu/${code}`, {
    margin: 1,
    width: 640,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0f2d6f",
      light: "#ffffff"
    }
  });

  return (
    <main className="print-qr-page">
      <section className="print-qr-card">
        <p className="admin-eyebrow">QR para mesa</p>
        <h1>{qr.table.label}</h1>
        <p className="admin-subtitle">
          {qr.venue.name}
          {qr.table.area ? ` · ${qr.table.area}` : ""}
        </p>

        <div className="print-qr-image">
          <img src={qrImage} alt={`Código QR de ${qr.table.label}`} />
        </div>

        <div className="print-qr-meta">
          <strong>{qr.code}</strong>
          <span>Escanea para abrir el menú de esta mesa.</span>
        </div>

        <PrintQrActions />
      </section>
    </main>
  );
}
