import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { MenuExperience } from "../../../components/menu-experience";
import { getGuestSessionDetails, getVenueMenu } from "../../../lib/api";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function SessionPage({ params }: PageProps) {
  const { id: sessionId } = await params;

  const cookieStore = await cookies();
  const token = cookieStore.get("participant_token")?.value;

  if (!token) {
    return <SessionExpiredMessage />;
  }

  // Llamar al API pasando el token del participante para validar
  const sessionDetails = await getGuestSessionDetails(sessionId, {
    Cookie: `participant_token=${token}`
  }).catch(() => null);

  if (!sessionDetails) {
    return <SessionExpiredMessage />;
  }

  const initialMenu = await getVenueMenu(sessionDetails.venue.id, "latest").catch(() => null);

  if (!initialMenu) {
    notFound();
  }

  return (
    <MenuExperience
      code={sessionDetails.table.code}
      venue={sessionDetails.venue}
      table={sessionDetails.table}
      initialMenu={initialMenu}
      sessionId={sessionId}
      participantId={sessionDetails.participantId}
      participantName={sessionDetails.name}
    />
  );
}

function SessionExpiredMessage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0f172a",
        padding: "20px",
        fontFamily: "'Outfit', 'Inter', sans-serif"
      }}
    >
      <main
        style={{
          width: "100%",
          maxWidth: "400px",
          background: "#1e293b",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "20px",
          padding: "40px 24px",
          textAlign: "center",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.3)"
        }}
      >
        <div style={{ fontSize: "3.5rem", marginBottom: "20px" }}>⏳</div>
        <h1
          style={{
            fontSize: "1.5rem",
            color: "#ffffff",
            fontWeight: 700,
            marginBottom: "12px"
          }}
        >
          Sesión Expirada o Inválida
        </h1>
        <p
          style={{
            fontSize: "0.95rem",
            color: "#94a3b8",
            lineHeight: 1.6,
            margin: 0
          }}
        >
          Tu sesión de mesa ha finalizado o el enlace es incorrecto. 
          Por favor, escanea el código QR físico de tu mesa para iniciar una nueva sesión.
        </p>
      </main>
    </div>
  );
}

export async function generateMetadata({ params }: PageProps) {
  const { id: sessionId } = await params;
  const cookieStore = await cookies();
  const token = cookieStore.get("participant_token")?.value;

  if (!token) {
    return { title: "Sesión Expirada · Menus" };
  }

  const sessionDetails = await getGuestSessionDetails(sessionId, {
    Cookie: `participant_token=${token}`
  }).catch(() => null);

  return {
    title: sessionDetails?.venue.name
      ? `${sessionDetails.venue.name} · Mesa ${sessionDetails.table.label}`
      : "Menú · Menus SaaS"
  };
}
