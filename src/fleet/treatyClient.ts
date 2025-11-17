import { edenTreaty } from "@elysiajs/eden";

import type { App } from "../http/app";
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

const treaty = edenTreaty<App>(apiBase, {
  $fetch: {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
  },
});

type EnsureableResult<TData> =
  | { data: TData; error: null }
  | { data: null; error: { status: number | string; value?: unknown } };

function ensureData<TData>(result: EnsureableResult<TData>): TData {
  if (result.error) {
    const errorPayload = result.error.value as { error?: string; detail?: string } | string | null;
    const message =
      typeof errorPayload === "string"
        ? errorPayload
        : (errorPayload?.error ?? errorPayload?.detail ?? "Request failed");

    const err = new Error(message) as ApiError;
    err.status =
      typeof result.error.status === "number"
        ? result.error.status
        : Number.parseInt(String(result.error.status), 10);
    throw err;
  }

  return result.data;
}

function normalizeSessionResponse(
  payload:
    | SessionResponse
    | {
        user: null;
        organizationId?: string | null;
      },
): SessionResponse {
  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid session payload from API");
  }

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
  return (
    typeof candidate.tenant === "object" &&
    candidate.tenant !== null &&
    typeof candidate.tenant.id === "string" &&
    Array.isArray(candidate.properties)
  );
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
  const result = await treaty.api.session.get({});
  const payload = ensureData(result);
  return normalizeSessionResponse(payload);
}

export async function fetchFleet(): Promise<FleetResponse> {
  const result = await treaty.api.fleet.get({});
  const payload = ensureData(result);

  if (isFleetResponse(payload)) {
    return payload;
  }

  const err = new Error(
    isFleetError(payload) ? payload.error : "Fleet API returned an invalid payload",
  ) as ApiError;
  err.status = result.status;
  throw err;
}

interface DiscoveryResponse {
  devices: DiscoveredHardware[];
}

interface ActivateUnitResponse {
  unit: FleetWateringUnit;
}

export async function discoverHardware(): Promise<DiscoveryResponse> {
  const result = await treaty.api.hardware.discover.get({});
  return ensureData(result);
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
  const result = await treaty.api.properties.post({
    body: payload,
  });
  const response = ensureData(result) as CreatePropertyResponse;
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
  const result = await treaty.api.properties[propertyId].units.post({
    body: payload,
  });
  return ensureData(result) as CreatePlannedUnitResponse;
}

export async function activateUnit(
  unitId: string,
  payload: { serialNumber?: string; discoveredUnitId?: string },
): Promise<FleetWateringUnit> {
  const result = await treaty.api.units[unitId].activate.post({
    body: payload,
  });
  const response = ensureData(result) as ActivateUnitResponse;
  return response.unit;
}
