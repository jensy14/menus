import { NextRequest, NextResponse } from "next/server";
import { getGuestSessionDetails } from "../../../../lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  
  const token = request.cookies.get("participant_token")?.value;
  const response = NextResponse.json({ success: true });
  
  if (sessionId && token) {
    try {
      // Validar si el token actual de la cookie sigue siendo válido para este sessionId.
      // Si devuelve éxito, significa que esta pestaña pertenece a una sesión activa diferente (ej. Cliente 2)
      // y no debemos borrar su cookie.
      const details = await getGuestSessionDetails(sessionId, {
        Cookie: `participant_token=${token}`
      });
      if (details) {
        return response;
      }
    } catch (e) {
      // El token es inválido o no pertenece a esta sesión (ya expiró). Procedemos a borrarlo.
    }
  }
  
  // Eliminar la cookie HttpOnly del participante
  response.cookies.delete("participant_token");
  
  return response;
}
