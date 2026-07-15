import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getQrLookup, getGuestSessionDetails } from "../../../lib/api";
import { WelcomeScreen } from "../../../components/welcome-screen";

type PageProps = {
  params: Promise<{
    code: string;
  }>;
};

export default async function MenuCodePage({ params }: PageProps) {
  const { code } = await params;
  const qr = await getQrLookup(code).catch(() => null);

  if (!qr) {
    notFound();
  }

  const cookieStore = await cookies();
  const token = cookieStore.get("participant_token")?.value;

  let canRedirect = false;
  if (qr.hasActiveSession && token && qr.activeSessionId) {
    // Validar si el token de la cookie pertenece a la sesión activa actual de la mesa
    const sessionDetails = await getGuestSessionDetails(qr.activeSessionId, {
      Cookie: `participant_token=${token}`
    }).catch(() => null);
    
    if (sessionDetails) {
      canRedirect = true;
    }
  }

  if (canRedirect && qr.activeSessionId) {
    redirect(`/session/${qr.activeSessionId}`);
  }

  return (
    <WelcomeScreen
      code={code}
      venueName={qr.venue.name}
      tableName={qr.table.label}
      hasActiveSession={qr.hasActiveSession}
    />
  );
}

export async function generateMetadata({ params }: PageProps) {
  const { code } = await params;
  const qr = await getQrLookup(code).catch(() => null);

  return {
    title: qr?.venue.name ? `${qr.venue.name} · Mesa ${qr.table.label}` : "Menú · Menus SaaS",
    description: qr?.venue.name ? `Explora el menú interactivo de ${qr.venue.name}` : "Menú interactivo"
  };
}
