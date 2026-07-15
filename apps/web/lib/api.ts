const isServer = typeof window === "undefined";

export const API_BASE_URL = isServer
  ? process.env.BACKEND_API_URL ??
    (process.env.NODE_ENV === "production"
      ? "http://5.161.245.224:4000"
      : "http://localhost:3000/api/backend")
  : process.env.NEXT_PUBLIC_API_URL ?? "/api/backend";

type ApiEnvelope<T> = {
  success: true;
  data: T;
};

type MenuCategory = {
  id: string;
  name: string;
  emoji: string;
  order: number;
};

type MenuMedia = {
  type: string;
  src: string;
  alt: string;
};

type MenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  descriptionLong: string;
  ingredients: string[];
  allergens: string[];
  calories: number | null;
  price: number;
  offerPrice: number | null;
  offerLabel: string | null;
  featured: boolean;
  sortOrder: number;
  etaMinutes: number;
  likes: number;
  ordersCount: number;
  media: MenuMedia[];
};

type Venue = {
  id: string;
  name: string;
  kind: "restaurant" | "foodpark";
  city: string | null;
  baseColor?: string | null;
  parentId?: string | null;
};

type Table = {
  id: string;
  label: string;
  code: string;
  area: string | null;
};

export type QrLookupResponse = {
  code: string;
  venue: Venue;
  table: Table;
  hasActiveSession: boolean;
  activeSessionId: string | null;
};

export type PublicVenueDirectoryResponse = {
  scope: {
    parentId: string | null;
    parentName: string | null;
    title: string;
    subtitle: string;
  };
  venues: Array<{
    id: string;
    name: string;
    kind: "restaurant" | "foodpark";
    city: string | null;
    baseColor: string | null;
    parentId: string | null;
    parentName: string | null;
    menuCode: string | null;
  }>;
};

export type VenueMenuResponse = {
  venueId: string;
  sort: string;
  venue?: {
    id: string;
    name: string;
    baseColor: string | null;
  };
  categories: MenuCategory[];
  items: MenuItem[];
};

export type CartItemResponse = {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  etaMinutes: number;
  notes: string | null;
};

export type CartResponse = {
  cartId: string | null;
  status: string;
  items: CartItemResponse[];
};

export type OrderResponse = {
  orderId: string;
  status: string;
};

export type WaiterRequestResponse = {
  requestId: string;
  type: "call_waiter" | "request_bill";
  status: string;
};

export type LikeResponse = {
  itemId: string;
  likes: number;
};

export type SessionResponse = {
  sessionId: string;
  participantId: string;
  name: string;
  code: string;
};

async function request<T>(path: string, init?: RequestInit, headers?: HeadersInit): Promise<T> {
  const body = init?.body;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: isFormData ? { ...(headers ?? {}), ...(init?.headers ?? {}) } : { "Content-Type": "application/json", ...(headers ?? {}), ...(init?.headers ?? {}) },
    cache: "no-store"
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<T>
    | { success: false; error?: string }
    | null;

  if (!response.ok || !payload || payload.success !== true) {
    throw new Error(payload && "error" in payload ? payload.error ?? "Request failed" : "Request failed");
  }

  return payload.data;
}

export async function getQrLookup(code: string) {
  return request<QrLookupResponse>(`/v1/public/qr/${encodeURIComponent(code)}`);
}

export async function getPublicVenueDirectory(parentId?: string | null) {
  const suffix = parentId ? `?parentId=${encodeURIComponent(parentId)}` : "";
  return request<PublicVenueDirectoryResponse>(`/v1/public/venues${suffix}`);
}

export async function getVenueMenu(venueId: string, sort: "latest" | "popular" = "latest") {
  return request<VenueMenuResponse>(
    `/v1/public/venues/${encodeURIComponent(venueId)}/menu?sort=${sort}`
  );
}

export async function createGuestSession(code: string, name: string) {
  return request<SessionResponse>("/v1/public/sessions", {
    method: "POST",
    body: JSON.stringify({ code, name })
  });
}

export async function addCartItem(
  sessionId: string,
  menuItemId: string,
  quantity = 1,
  notes?: string | null
) {
  return request<CartResponse>(`/v1/public/carts/${encodeURIComponent(sessionId)}/items`, {
    method: "POST",
    body: JSON.stringify({ menuItemId, quantity, notes })
  });
}

export async function getCart(sessionId: string) {
  return request<CartResponse>(`/v1/public/carts/${encodeURIComponent(sessionId)}`);
}

export async function updateCartItem(
  sessionId: string,
  cartItemId: string,
  body: { quantity?: number; notes?: string | null }
) {
  return request<CartResponse>(
    `/v1/public/carts/${encodeURIComponent(sessionId)}/items/${encodeURIComponent(cartItemId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body)
    }
  );
}

export async function removeCartItem(sessionId: string, cartItemId: string) {
  return request<CartResponse>(
    `/v1/public/carts/${encodeURIComponent(sessionId)}/items/${encodeURIComponent(cartItemId)}`,
    {
      method: "DELETE"
    }
  );
}

export async function submitOrder(sessionId: string, notes?: string) {
  return request<OrderResponse>("/v1/public/orders", {
    method: "POST",
    body: JSON.stringify({ sessionId, notes })
  });
}
export type CustomerOrder = {
  id: string;
  status: "draft" | "submitted" | "accepted" | "in_kitchen" | "served" | "closed" | "cancelled";
  createdAt: string;
  notes: string | null;
  participantName: string;
  items: Array<{
    title: string;
    quantity: number;
    unitPrice: number;
  }>;
};

export async function getCustomerOrders(sessionId: string) {
  return request<CustomerOrder[]>(`/v1/public/sessions/${encodeURIComponent(sessionId)}/orders`);
}

export async function requestWaiter(
  sessionId: string,
  type: "call_waiter" | "request_bill"
) {
  return request<WaiterRequestResponse>("/v1/public/waiter-requests", {
    method: "POST",
    body: JSON.stringify({ sessionId, type })
  });
}

export async function likeMenuItem(sessionId: string, itemId: string) {
  return request<LikeResponse>(`/v1/public/items/${encodeURIComponent(itemId)}/likes`, {
    method: "POST",
    body: JSON.stringify({ sessionId })
  });
}

export type AdminOverviewResponse = {
  activeTables: number;
  openOrders: number;
  todaySales: number;
  averagePrepMinutes: number;
  likesCount: number;
  openWaiterRequests: number;
};

export type AdminPlatformResponse = {
  metrics: {
    tenantsCount: number;
    venuesCount: number;
    restaurantsCount: number;
    foodparksCount: number;
    activeSubscriptionsCount: number;
    activePlansCount: number;
    confirmedPaymentsCount: number;
    confirmedPaymentsTotal: number;
  };
  tenants: Array<{
    id: string;
    name: string;
    slug: string;
    createdAt: string;
    updatedAt: string;
    venuesCount: number;
    subscriptionsCount: number;
  }>;
  venues: Array<{
    id: string;
    tenantId: string;
    tenantName: string;
    parentId: string | null;
    parentName: string | null;
    kind: "restaurant" | "foodpark";
    name: string;
    city: string | null;
    baseColor: string | null;
    createdAt: string;
    updatedAt: string;
    areasCount: number;
    tablesCount: number;
    menuItemsCount: number;
    teamMembersCount: number;
  }>;
  subscriptions: Array<{
    id: string;
    tenantId: string;
    tenantName: string;
    venueId: string | null;
    venueName: string | null;
    planId: string | null;
    planName: string | null;
    plan: string;
    status: string;
    startsAt: string | null;
    endsAt: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
  plans: Array<{
    id: string;
    code: string;
    name: string;
    description: string | null;
    price: number;
    currency: string;
    durationDays: number;
    active: boolean;
    sortOrder: number;
    createdAt: string;
    updatedAt: string;
  }>;
  payments: Array<{
    id: string;
    tenantId: string;
    tenantName: string | null;
    venueId: string;
    venueName: string | null;
    subscriptionId: string | null;
    planId: string;
    planName: string | null;
    planCode: string | null;
    amount: number;
    currency: string;
    durationDays: number;
    method: string;
    reference: string | null;
    notes: string | null;
    status: string;
    paidAt: string;
    coveredFrom: string;
    coveredUntil: string;
    confirmedByEmail: string;
    voidedAt: string | null;
    voidedByEmail: string | null;
    voidReason: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
};

export async function getAdminOverview(venueId?: string, headers?: HeadersInit) {
  const suffix = venueId ? `?venueId=${encodeURIComponent(venueId)}` : "";
  return request<AdminOverviewResponse>(`/v1/admin/overview${suffix}`, undefined, headers);
}

export async function getAdminPlatform(headers?: HeadersInit) {
  return request<AdminPlatformResponse>("/v1/admin/platform", undefined, headers);
}

export type AdminMenuCategory = {
  id: string;
  name: string;
  emoji: string | null;
  active: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: string;
    categoryId: string;
    name: string;
    price: number;
    offerPrice: number | null;
    offerLabel: string | null;
    featured: boolean;
    sortOrder: number;
    likes: number;
    ordersCount: number;
    active: boolean;
    description: string;
    descriptionLong: string | null;
    ingredients: string[];
    allergens: string[];
    calories: number | null;
    etaMinutes: number;
    media: Array<{
      type: string;
      src: string;
      alt: string;
      order: number;
    }>;
    createdAt: string;
    updatedAt: string;
  }>;
};

export async function getAdminMenu(venueId?: string, headers?: HeadersInit) {
  const suffix = venueId ? `?venueId=${encodeURIComponent(venueId)}` : "";
  return request<AdminMenuCategory[]>(`/v1/admin/menu${suffix}`, undefined, headers);
}

export async function getAdminAreas(venueId?: string, headers?: HeadersInit) {
  const suffix = venueId ? `?venueId=${encodeURIComponent(venueId)}` : "";
  return request<AdminArea[]>(`/v1/admin/areas${suffix}`, undefined, headers);
}

export type AdminArea = {
  id: string;
  venueId: string;
  name: string;
  order: number;
  tablesCount: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminTable = {
  id: string;
  label: string;
  code: string;
  area: string | null;
  areaId: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  sessionActive: boolean;
};

export async function createAdminMenuCategory(
  body: { venueId?: string; name: string; emoji?: string; order?: number },
  headers?: HeadersInit
) {
  return request<{ id: string; venueId: string; name: string; emoji: string; order: number }>(
    "/v1/admin/menu/categories",
    {
      method: "POST",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function createAdminMenuItem(
  body:
    | {
    venueId?: string;
    categoryId: string;
    name: string;
    description: string;
    descriptionLong?: string;
    ingredients?: string[];
    allergens?: string[];
    calories?: number | null;
    price: number;
    offerPrice?: number | null;
    offerLabel?: string;
    featured?: boolean;
    sortOrder?: number;
    etaMinutes: number;
    active?: boolean;
    media?: Array<{ type: string; src: string; alt: string; order?: number }>;
  }
  | FormData,
  headers?: HeadersInit
) {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  return request<{ id: string; venueId: string; categoryId: string; name: string; description: string; descriptionLong: string | null; price: number; etaMinutes: number; active: boolean }>(
    "/v1/admin/menu/items",
    {
      method: "POST",
      body: isFormData ? body : JSON.stringify(body)
    },
    headers
  );
}

export async function updateAdminMenuItem(
  itemId: string,
  body:
    | {
    name?: string;
    description?: string;
    descriptionLong?: string;
    ingredients?: string[];
    allergens?: string[];
    calories?: number | null;
    price?: number;
    offerPrice?: number | null;
    offerLabel?: string | null;
    featured?: boolean;
    sortOrder?: number;
    etaMinutes?: number;
    active?: boolean;
    categoryId?: string;
    media?: Array<{ type: string; src: string; alt: string; order?: number }>;
  }
  | FormData,
  headers?: HeadersInit
) {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  return request<{ id: string; name: string; price: number; offerPrice: number | null; etaMinutes: number; active: boolean }>(
    `/v1/admin/menu/items/${encodeURIComponent(itemId)}`,
    {
      method: "PATCH",
      body: isFormData ? body : JSON.stringify(body)
    },
    headers
  );
}

export async function updateAdminMenuCategory(
  categoryId: string,
  body: {
    name?: string;
    emoji?: string;
    order?: number;
    active?: boolean;
  },
  headers?: HeadersInit
) {
  return request<{ id: string; name: string; emoji: string | null; order: number; active: boolean }>(
    `/v1/admin/menu/categories/${encodeURIComponent(categoryId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function createAdminArea(body: { venueId?: string; name: string; order?: number }, headers?: HeadersInit) {
  return request<{ id: string; venueId: string; name: string; order: number }>(
    "/v1/admin/areas",
    {
      method: "POST",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function updateAdminArea(
  areaId: string,
  body: { name?: string; order?: number },
  headers?: HeadersInit
) {
  return request<{ id: string; venueId: string; name: string; order: number }>(
    `/v1/admin/areas/${encodeURIComponent(areaId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function createAdminTable(
  body: { venueId?: string; areaId?: string | null; label: string; code?: string; active?: boolean },
  headers?: HeadersInit
) {
  return request<{ id: string; venueId: string; areaId: string | null; label: string; code: string; active: boolean }>(
    "/v1/admin/tables",
    {
      method: "POST",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function updateAdminTable(
  tableId: string,
  body: { areaId?: string | null; label?: string; code?: string; active?: boolean },
  headers?: HeadersInit
) {
  return request<{ id: string; venueId: string; areaId: string | null; label: string; code: string; active: boolean }>(
    `/v1/admin/tables/${encodeURIComponent(tableId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function deleteAdminTable(tableId: string, headers?: HeadersInit) {
  return request<{ id: string }>(
    `/v1/admin/tables/${encodeURIComponent(tableId)}`,
    {
      method: "DELETE"
    },
    headers
  );
}

export async function getAdminTables(
  venueId?: string,
  headers?: HeadersInit
) {
  const suffix = venueId ? `?venueId=${encodeURIComponent(venueId)}` : "";
  return request<AdminTable[]>(`/v1/admin/tables${suffix}`, undefined, headers);
}

export type AdminTeamMember = {
  id: string;
  venueId: string | null;
  name: string;
  email: string;
  role: "super_admin" | "owner" | "manager" | "kitchen" | "waiter" | "cashier" | "analyst";
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export async function getAdminTeam(venueId?: string, headers?: HeadersInit) {
  const suffix = venueId ? `?venueId=${encodeURIComponent(venueId)}` : "";
  return request<AdminTeamMember[]>(`/v1/admin/team${suffix}`, undefined, headers);
}

export async function createAdminTeamMember(
  body: {
    venueId?: string | null;
    name: string;
    email: string;
    role: AdminTeamMember["role"];
    active?: boolean;
  },
  headers?: HeadersInit
) {
  return request<AdminTeamMember>(
    "/v1/admin/team",
    {
      method: "POST",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function updateAdminTeamMember(
  memberId: string,
  body: Partial<{
    venueId: string | null;
    name: string;
    email: string;
    role: AdminTeamMember["role"];
    active: boolean;
  }>,
  headers?: HeadersInit
) {
  return request<AdminTeamMember>(
    `/v1/admin/team/${encodeURIComponent(memberId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function deleteAdminTeamMember(memberId: string, headers?: HeadersInit) {
  return request<{ id: string }>(
    `/v1/admin/team/${encodeURIComponent(memberId)}`,
    {
      method: "DELETE"
    },
    headers
  );
}

export async function updateAdminTenant(
  tenantId: string,
  body: { name?: string; slug?: string },
  headers?: HeadersInit
) {
  return request<{ id: string; name: string; slug: string }>(
    `/v1/admin/platform/tenants/${encodeURIComponent(tenantId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function updateAdminVenue(
  venueId: string,
  body: {
    tenantId?: string;
    parentId?: string | null;
    kind?: "restaurant" | "foodpark";
    name?: string;
    city?: string | null;
    baseColor?: string | null;
  },
  headers?: HeadersInit
) {
  return request<{
    id: string;
    tenantId: string;
    parentId: string | null;
    kind: "restaurant" | "foodpark";
    name: string;
    city: string | null;
    baseColor: string | null;
  }>(
    `/v1/admin/platform/venues/${encodeURIComponent(venueId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function createAdminTenant(
  body: { name: string; slug?: string },
  headers?: HeadersInit
) {
  return request<{ id: string; name: string; slug: string }>(
    "/v1/admin/platform/tenants",
    {
      method: "POST",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function createAdminVenue(
  body: {
    tenantId: string;
    parentId?: string | null;
    kind: "restaurant" | "foodpark";
    name: string;
    city?: string | null;
    baseColor?: string | null;
  },
  headers?: HeadersInit
) {
  return request<{
    id: string;
    tenantId: string;
    parentId: string | null;
    kind: "restaurant" | "foodpark";
    name: string;
    city: string | null;
    baseColor: string | null;
  }>(
    "/v1/admin/platform/venues",
    {
      method: "POST",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function createAdminSubscription(
  body: {
    tenantId: string;
    venueId?: string | null;
    planId?: string | null;
    plan: string;
    status?: string;
    startsAt?: string | null;
    endsAt?: string | null;
  },
  headers?: HeadersInit
) {
  return request<{ id: string; tenantId: string; venueId: string | null; planId: string | null; plan: string; status: string }>(
    "/v1/admin/platform/subscriptions",
    {
      method: "POST",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function updateAdminSubscription(
  subscriptionId: string,
  body: {
    tenantId?: string;
    venueId?: string | null;
    planId?: string | null;
    plan?: string;
    status?: string;
    startsAt?: string | null;
    endsAt?: string | null;
  },
  headers?: HeadersInit
) {
  return request<{ id: string; tenantId: string; venueId: string | null; planId: string | null; plan: string; status: string }>(
    `/v1/admin/platform/subscriptions/${encodeURIComponent(subscriptionId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function createAdminSubscriptionPlan(
  body: {
    code?: string;
    name: string;
    description?: string | null;
    price: number;
    currency?: string;
    durationDays: number;
    active?: boolean;
    sortOrder?: number;
  },
  headers?: HeadersInit
) {
  return request<AdminPlatformResponse["plans"][number]>(
    "/v1/admin/platform/plans",
    {
      method: "POST",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function updateAdminSubscriptionPlan(
  planId: string,
  body: Partial<{
    code: string;
    name: string;
    description: string | null;
    price: number;
    currency: string;
    durationDays: number;
    active: boolean;
    sortOrder: number;
  }>,
  headers?: HeadersInit
) {
  return request<AdminPlatformResponse["plans"][number]>(
    `/v1/admin/platform/plans/${encodeURIComponent(planId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function createAdminManualPayment(
  body: {
    venueId: string;
    planId: string;
    amount?: number;
    currency?: string;
    durationDays?: number;
    method: string;
    reference?: string | null;
    notes?: string | null;
    paidAt?: string | null;
  },
  headers?: HeadersInit
) {
  return request<AdminPlatformResponse["payments"][number]>(
    "/v1/admin/platform/payments",
    {
      method: "POST",
      body: JSON.stringify(body)
    },
    headers
  );
}

export async function voidAdminManualPayment(paymentId: string, body: { reason?: string | null }, headers?: HeadersInit) {
  return request<AdminPlatformResponse["payments"][number]>(
    `/v1/admin/platform/payments/${encodeURIComponent(paymentId)}/void`,
    {
      method: "POST",
      body: JSON.stringify(body)
    },
    headers
  );
}

export type KitchenOrder = {
  id: string;
  table: string;
  area: string | null;
  status: "draft" | "submitted" | "accepted" | "in_kitchen" | "served" | "closed" | "cancelled";
  total: number;
  createdAt: string;
  etaMinutes: number;
  items: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    notes: string | null;
  }>;
};

export type KitchenWaiterRequest = {
  id: string;
  table: string;
  type: "call_waiter" | "request_bill";
  status: "open" | "in_progress" | "closed";
  createdAt: string;
};

export type KitchenBoardResponse = {
  venueId: string | null;
  summary: {
    totalActive: number;
    inKitchen: number;
    servedToday: number;
    openWaiterRequests: number;
    averageQueueMinutes: number;
  };
  orders: KitchenOrder[];
  waiterRequests: KitchenWaiterRequest[];
};

export async function getKitchenBoard(venueId?: string, headers?: HeadersInit) {
  const suffix = venueId ? `?venueId=${encodeURIComponent(venueId)}` : "";
  return request<KitchenBoardResponse>(`/v1/admin/kitchen${suffix}`, undefined, headers);
}

export async function updateOrderStatus(
  orderId: string,
  status: KitchenOrder["status"]
) {
  return request<{ orderId: string; status: KitchenOrder["status"] }>(
    `/v1/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status })
    }
  );
}

export async function updateWaiterRequestStatus(
  requestId: string,
  status: KitchenWaiterRequest["status"]
) {
  return request<{ requestId: string; status: KitchenWaiterRequest["status"] }>(
    `/v1/admin/waiter-requests/${encodeURIComponent(requestId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status })
    }
  );
}

export type MediaResponse = {
  id: string;
  menuItemId: string;
  type: string;
  src: string;
  alt: string;
  order: number;
};

export async function uploadAdminMenuItemMedia(itemId: string, file: File): Promise<MediaResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/v1/admin/menu/items/${encodeURIComponent(itemId)}/media`, {
    method: "POST",
    body: formData,
    // No se incluye Content-Type: el browser lo agrega automáticamente con el boundary correcto
    cache: "no-store"
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<MediaResponse>
    | { success: false; error?: string }
    | null;

  if (!response.ok || !payload || payload.success !== true) {
    throw new Error(
      payload && "error" in payload ? payload.error ?? "Error al subir la imagen" : "Error al subir la imagen"
    );
  }

  return payload.data;
}

export async function deleteAdminMenuItemMedia(itemId: string, mediaId: string) {
  return request<{ id: string }>(
    `/v1/admin/menu/items/${encodeURIComponent(itemId)}/media/${encodeURIComponent(mediaId)}`,
    { method: "DELETE" }
  );
}

export async function closeAdminTableSession(tableId: string, headers?: HeadersInit) {
  return request<{ tableId: string; sessionClosed: boolean }>(
    `/v1/admin/tables/${encodeURIComponent(tableId)}/close`,
    {
      method: "POST",
      body: JSON.stringify({})
    },
    headers
  );
}

export type SessionDetailsResponse = {
  sessionId: string;
  participantId: string;
  name: string;
  venue: Venue;
  table: Table;
};

export async function getGuestSessionDetails(sessionId: string, headers?: HeadersInit) {
  return request<SessionDetailsResponse>(
    `/v1/public/sessions/${encodeURIComponent(sessionId)}`,
    undefined,
    headers
  );
}
