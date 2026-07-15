import { prisma } from "../lib/prisma.js";
import crypto from "node:crypto";

export class SessionService {
  /**
   * Obtiene la sesión activa actual para una mesa, incluyendo participantes activos.
   */
  static async getActiveSessionByTable(tableId: string) {
    return prisma.guestSession.findFirst({
      where: {
        tableId,
        status: "ACTIVE"
      },
      include: {
        participants: {
          where: {
            status: "ACTIVE"
          }
        }
      }
    });
  }

  /**
   * Crea o recupera una sesión activa para una mesa.
   *
   * Utiliza un bloqueo pesimista (SELECT ... FOR UPDATE) sobre la tabla
   * para evitar condiciones de carrera si dos comensales escanean el QR
   * en el mismo instante.
   *
   * Siempre devuelve la sesión con `participants[]` incluidos para
   * mantener un contrato de retorno consistente.
   *
   * Si la sesión ya existía, actualiza `lastActivityAt` porque un nuevo
   * escaneo del QR representa actividad real en la mesa.
   */
  static async createSession(tableId: string) {
    return prisma.$transaction(async (tx) => {
      // 1. Bloqueo pesimista para serializar accesos concurrentes a la misma mesa
      await tx.$queryRawUnsafe(
        `SELECT id FROM "Table" WHERE id = $1 FOR UPDATE`,
        tableId
      );

      // 2. Buscar sesión activa existente (con participants para contrato consistente)
      const existing = await tx.guestSession.findFirst({
        where: {
          tableId,
          status: "ACTIVE"
        },
        include: {
          participants: {
            where: {
              status: "ACTIVE"
            }
          }
        }
      });

      if (existing) {
        // Escaneo del QR en mesa activa = actividad real
        await tx.guestSession.update({
          where: { id: existing.id },
          data: { lastActivityAt: new Date() }
        });
        return existing;
      }

      // 3. Crear nueva sesión (participants estará vacío por definición)
      return tx.guestSession.create({
        data: {
          tableId,
          status: "ACTIVE",
          lastActivityAt: new Date()
        },
        include: {
          participants: {
            where: {
              status: "ACTIVE"
            }
          }
        }
      });
    });
  }

  /**
   * Un comensal se une a una sesión existente.
   *
   * Verifica que la sesión destino esté ACTIVE antes de crear el participante.
   * Genera un token criptográficamente seguro (UUID v4 puro) y actualiza
   * `lastActivityAt` en la misma transacción para garantizar atomicidad.
   *
   * Lanza "SESSION_NOT_ACTIVE" si la sesión no existe o ya fue cerrada/expirada,
   * lo que permite a la capa HTTP devolver un código HTTP apropiado (409/410).
   */
  static async joinSession(sessionId: string, name: string) {
    return prisma.$transaction(async (tx) => {
      // Bloqueo pesimista para evitar condición de carrera con terminateSession
      await tx.$queryRawUnsafe(
        `SELECT id FROM "GuestSession" WHERE id = $1 FOR UPDATE`,
        sessionId
      );

      const session = await tx.guestSession.findUnique({
        where: { id: sessionId }
      });

      if (!session || session.status !== "ACTIVE") {
        throw new Error("SESSION_NOT_ACTIVE");
      }

      const token = crypto.randomUUID();

      const participant = await tx.guestParticipant.create({
        data: {
          sessionId,
          token,
          name: name.trim() || "Comensal",
          status: "ACTIVE"
        }
      });

      await tx.guestSession.update({
        where: { id: sessionId },
        data: { lastActivityAt: new Date() }
      });

      return participant;
    });
  }

  /**
   * Valida y obtiene un participante a partir de su token y sessionId.
   *
   * Verifica que:
   * - El token exista y corresponda al sessionId proporcionado.
   * - El participante esté ACTIVE.
   * - La sesión asociada esté ACTIVE.
   *
   * Incluye la tabla y el venue asociados para evitar queries adicionales
   * en los endpoints que necesitan esos datos.
   */
  static async getParticipantByToken(sessionId: string, token: string) {
    const participant = await prisma.guestParticipant.findUnique({
      where: { token },
      include: {
        session: {
          include: {
            table: {
              include: {
                venue: true,
                area: true
              }
            }
          }
        }
      }
    });

    if (
      !participant ||
      participant.sessionId !== sessionId ||
      participant.status !== "ACTIVE" ||
      participant.session.status !== "ACTIVE"
    ) {
      return null;
    }

    return participant;
  }

  /**
   * Registra actividad en una sesión para prevenir expiración por inactividad.
   *
   * Uso recomendado: operaciones secundarias donde la actualización de
   * lastActivityAt no necesita ser atómica con la operación principal
   * (por ejemplo, modificación de carrito, likes).
   *
   * Para operaciones críticas (creación de órdenes, llamadas al mesero),
   * la actualización de lastActivityAt debe hacerse dentro de la misma
   * transacción de la operación principal.
   */
  static async touchActivity(sessionId: string): Promise<void> {
    // Solo actualiza sesiones ACTIVE; ignora silenciosamente sesiones terminadas
    await prisma.guestSession.updateMany({
      where: { id: sessionId, status: "ACTIVE" },
      data: { lastActivityAt: new Date() }
    });
  }

  /**
   * Cierra una sesión de forma manual (mesero / administrador).
   */
  static async closeSession(sessionId: string) {
    return SessionService.terminateSession(sessionId, "CLOSED");
  }

  /**
   * Expira una sesión por inactividad (cron / proceso automático).
   */
  static async expireSession(sessionId: string) {
    return SessionService.terminateSession(sessionId, "EXPIRED");
  }

  /**
   * Lógica común de terminación de sesión.
   *
   * Dentro de una transacción:
   * 1. Cambia el estado de la sesión al estado final indicado.
   * 2. Establece `endedAt` con la fecha actual.
   * 3. Desactiva todos los participantes que aún estén ACTIVE.
   */
  private static async terminateSession(
    sessionId: string,
    status: "CLOSED" | "EXPIRED"
  ) {
    return prisma.$transaction(async (tx) => {
      // Solo termina sesiones que estén ACTIVE; previene doble cierre concurrente
      const result = await tx.guestSession.updateMany({
        where: { id: sessionId, status: "ACTIVE" },
        data: {
          status,
          endedAt: new Date()
        }
      });

      // Si ninguna fila fue afectada, la sesión ya no estaba ACTIVE
      if (result.count === 0) {
        return null;
      }

      await tx.guestParticipant.updateMany({
        where: {
          sessionId,
          status: "ACTIVE"
        },
        data: {
          status: "INACTIVE"
        }
      });

      return tx.guestSession.findUnique({
        where: { id: sessionId }
      });
    });
  }
}
