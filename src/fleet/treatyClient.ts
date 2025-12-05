import type {
  ApiError,
  DiscoveredHardware,
  FleetProperty,
  FleetResponse,
  FleetWateringUnit,
  SessionResponse,
} from "./types";

const inferredLocalApiBase =
  typeof window !== "undefined" && typeof window.location !== "undefined"
    ? window.location.hostname === "localhost"
      ? "http://localhost:4000"
      : window.location.origin
    : "http://localhost:4000";

const apiBase =
  typeof import.meta.env.VITE_API_BASE_URL === "string" &&
  import.meta.env.VITE_API_BASE_URL.length > 0
    ? import.meta.env.VITE_API_BASE_URL
    : inferredLocalApiBase;

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    credentials: "include",
    ...init,
    headers: buildHeaders(init?.headers),
  });

  return handleResponse<T>(response);
}

function buildHeaders(overrides?: HeadersInit): Headers {
  const headers = new Headers(overrides);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return headers;
}

async function handleResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const rawData: unknown = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      typeof rawData === "string"
        ? rawData || "Request failed"
        : typeof rawData === "object" && rawData !== null
          ? ((rawData as { error?: string; detail?: string }).error ??
            (rawData as { error?: string; detail?: string }).detail ??
            "Request failed")
          : "Request failed";

    const err = new Error(message) as ApiError;
    err.status = response.status;
    throw err;
  }

  return rawData as T;
}

function normalizeSessionResponse(
  payload:
    | SessionResponse
    | {
        user: null;
        organizationId?: string | null;
      },
): SessionResponse {
  if (payload.user === null) {
    return {
      user: null,
      organizationId: payload.organizationId ?? null,
    };
  }

  return {
    user: payload.user,
    organizationId: payload.organizationId ?? null,
  };
}

function isFleetResponse(payload: unknown): payload is FleetResponse {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  const candidate = payload as Partial<FleetResponse>;
  const tenantCandidate = (candidate as { tenant?: unknown }).tenant;
  if (typeof tenantCandidate !== "object" || tenantCandidate === null) {
    return false;
  }

  const tenantId = (tenantCandidate as { id?: unknown }).id;

  return typeof tenantId === "string" && Array.isArray(candidate.properties);
}

function isFleetError(payload: unknown): payload is { error: string } {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof (payload as { error: unknown }).error === "string"
  );
}

export async function fetchSession(): Promise<SessionResponse> {
  const payload = await apiRequest<
    SessionResponse | { user: null; organizationId?: string | null }
  >("/api/session");
  return normalizeSessionResponse(payload);
}

export async function fetchFleet(): Promise<FleetResponse> {
  const payload = await apiRequest<FleetResponse | { error?: string }>("/api/fleet");

  if (isFleetResponse(payload)) {
    return payload;
  }

  const err = new Error(
    isFleetError(payload) ? payload.error : "Fleet API returned an invalid payload",
  ) as ApiError;
  err.status = 500;
  throw err;
}

interface DiscoveryResponse {
  devices: DiscoveredHardware[];
}

interface ActivateUnitResponse {
  unit: FleetWateringUnit;
}

export async function discoverHardware(): Promise<DiscoveryResponse> {
  return apiRequest<DiscoveryResponse>("/api/hardware/discover");
}

interface CreatePropertyPayload {
  name: string;
  location?: string;
  timezone?: string;
}

interface CreatePropertyResponse {
  property: FleetProperty;
}

export async function createProperty(payload: CreatePropertyPayload): Promise<FleetProperty> {
  const response = await apiRequest<CreatePropertyResponse>("/api/properties", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return response.property;
}

interface CreatePlannedUnitResponse {
  propertyId: string;
  unit: FleetWateringUnit;
}

export async function createPlannedUnit(
  propertyId: string,
  payload: { label: string },
): Promise<CreatePlannedUnitResponse> {
  return apiRequest<CreatePlannedUnitResponse>(`/api/properties/${propertyId}/units`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function activateUnit(
  unitId: string,
  payload: { serialNumber?: string; discoveredUnitId?: string },
): Promise<FleetWateringUnit> {
  const response = await apiRequest<ActivateUnitResponse>(`/api/units/${unitId}/activate`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return response.unit;
}
