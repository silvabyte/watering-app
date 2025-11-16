export interface SessionResponse {
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
  } | null;
  organizationId: string | null;
}

export interface FleetResponse {
  tenant: {
    id: string;
    name: string;
    slug: string;
  };
  properties: FleetProperty[];
}

export interface FleetProperty {
  id: string;
  name: string;
  location: string | null;
  timezone: string;
  wateringUnits: FleetWateringUnit[];
}

export interface FleetWateringUnit {
  id: string;
  label: string;
  propertyId: string;
  status: "idle" | "watering" | "alert" | "unreachable";
  lifecycle: "planned" | "live";
  serialNumber: string | null;
  lastHeartbeatAt: string | null;
  zones: FleetZone[];
}

export interface FleetZone {
  id: string;
  name: string;
  flowRateMlPerMin: number;
  targetMoisturePct: number;
  sequence: number;
  isActive: boolean;
}

export interface ApiError extends Error {
  status?: number;
}

export interface DiscoveredHardware {
  id: string;
  label: string;
  serialNumber: string;
  signalStrength: number;
}
