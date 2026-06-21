import Fastify from "fastify";
import { demoCategories, demoMenuItems, demoVenue } from "@menus/shared/prototype";

export function createServer() {
  const app = Fastify({
    logger: true
  });

  app.get("/health", async () => ({
    success: true,
    data: {
      service: "menus-api",
      status: "ok"
    }
  }));

  app.get("/v1/public/qr/:code", async (request) => {
    const { code } = request.params as { code: string };
    return {
      success: true,
      data: {
        code,
        venue: demoVenue,
        table: {
          id: "table_12",
          label: "Mesa 12",
          area: "Terraza"
        }
      }
    };
  });

  app.get("/v1/public/venues/:venueId/menu", async (request) => {
    const { venueId } = request.params as { venueId: string };
    return {
      success: true,
      data: {
        venueId,
        categories: demoCategories,
        items: demoMenuItems
      }
    };
  });

  app.get("/v1/admin/overview", async () => ({
    success: true,
    data: {
      activeTables: 18,
      openOrders: 7,
      todaySales: 1240,
      averagePrepMinutes: 13
    }
  }));

  return app;
}

