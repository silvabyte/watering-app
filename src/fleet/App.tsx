import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import clsx from "clsx";
import { useEffect, useMemo, useState, type MouseEventHandler, type ReactNode } from "react";

import { FleetCanvas, type UnitSelectionPayload } from "./components/FleetCanvas";
import {
  activateUnit,
  createPlannedUnit,
  createProperty,
  discoverHardware,
  fetchFleet,
  fetchSession,
} from "./treatyClient";
import type { ApiError, DiscoveredHardware, FleetProperty } from "./types";

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <FleetApp />
    </QueryClientProvider>
  );
}

function FleetApp() {
  const [panelView, setPanelView] = useState<PanelView>({ type: "none" });
  const [selectedUnit, setSelectedUnit] = useState<UnitSelectionPayload | null>(null);
  const queryClient = useQueryClient();

  const sessionQuery = useQuery({
    queryKey: ["session"],
    queryFn: fetchSession,
    retry: false,
  });

  const fleetQuery = useQuery({
    queryKey: ["fleet"],
    queryFn: fetchFleet,
    enabled: Boolean(sessionQuery.data?.user),
    refetchOnWindowFocus: false,
  });

  const discoveryQuery = useQuery({
    queryKey: ["hardware", "discover"],
    queryFn: discoverHardware,
    enabled: panelView.type === "discover",
    refetchOnWindowFocus: false,
  });

  const propertyMutation = useMutation({
    mutationFn: createProperty,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["fleet"] });
      setPanelView({ type: "none" });
    },
  });

  const plannedUnitMutation = useMutation({
    mutationFn: async (payload: { propertyId: string; label: string }) =>
      createPlannedUnit(payload.propertyId, { label: payload.label }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["fleet"] });
      setPanelView({ type: "none" });
    },
  });

  const activationMutation = useMutation({
    mutationFn: async (payload: {
      unitId: string;
      serialNumber?: string;
      discoveredUnitId?: string;
    }) => {
      const requestBody: { serialNumber?: string; discoveredUnitId?: string } = {};
      if (payload.serialNumber) {
        requestBody.serialNumber = payload.serialNumber;
      }
      if (payload.discoveredUnitId) {
        requestBody.discoveredUnitId = payload.discoveredUnitId;
      }
      return activateUnit(payload.unitId, requestBody);
    },
    onSuccess: async (updatedUnit) => {
      await queryClient.invalidateQueries({ queryKey: ["fleet"] });
      setSelectedUnit((prev) =>
        prev && prev.unit.id === updatedUnit.id
          ? { ...prev, unit: { ...prev.unit, ...updatedUnit } }
          : prev,
      );
      setPanelView({ type: "unitDetails" });
    },
  });

  const fleet = fleetQuery.data ?? null;
  const stats = useMemo(
    () => (fleet ? summarizeFleet(fleet) : { plannedUnits: 0, liveUnits: 0 }),
    [fleet],
  );

  if (sessionQuery.isLoading) {
    return (
      <StatePanel
        title="Checking WorkOS session..."
        subtitle="Hold tight while we confirm your credentials."
      />
    );
  }

  if (isUnauthorized(sessionQuery.error)) {
    return (
      <StatePanel
        title="Sign in to view fleets"
        subtitle="Connect via the hosted WorkOS AuthKit flow to retrieve tenant-scoped data."
        actionLabel="Sign in"
        onAction={redirectToLogin}
      />
    );
  }

  if (sessionQuery.error) {
    return (
      <StatePanel
        title="Unable to load the session"
        subtitle="We could not verify your WorkOS session. Try again or contact support if the issue persists."
        actionLabel="Retry"
        onAction={() => {
          void sessionQuery.refetch();
        }}
      />
    );
  }

  if (fleetQuery.isLoading) {
    return (
      <StatePanel
        title="Loading Fleet Manager…"
        subtitle="Hydrating properties, zones, and watering units."
      />
    );
  }

  if (fleetQuery.error) {
    return (
      <StatePanel
        title="Fleet data unavailable"
        subtitle="We couldn't fetch fleet data for your tenant. Try refreshing."
        actionLabel="Reload"
        onAction={() => {
          void fleetQuery.refetch();
        }}
      />
    );
  }

  if (!fleet) {
    return (
      <StatePanel
        title="Loading Fleet Manager…"
        subtitle="Hydrating properties, zones, and watering units."
      />
    );
  }

  const canDiscover = selectedUnit?.unit.lifecycle === "planned";
  const activationError =
    activationMutation.error instanceof Error ? activationMutation.error.message : null;

  const openPanel = (type: PanelType) => {
    setPanelView({ type });
  };
  const closePanel = () => {
    setPanelView({ type: "none" });
  };
  const handleUnitSelect = (selection: UnitSelectionPayload) => {
    setSelectedUnit(selection);
    openPanel("unitDetails");
  };
  const handleCanvasClear = () => {
    setSelectedUnit(null);
    if (panelView.type === "unitDetails") {
      closePanel();
    }
  };

  const withPanel = panelView.type !== "none";
  const canCreateUnit = fleet.properties.length > 0;

  return (
    <div className="fleet-stage">
      <FleetCanvas
        fleet={fleet}
        selectedUnitId={selectedUnit?.unit.id ?? null}
        onSelectUnit={handleUnitSelect}
        onBackgroundClick={handleCanvasClear}
      />

      <div className="fleet-floating-meta">
        <div>
          <p className="fleet-eyebrow">Fleet Manager</p>
          <h1>{fleet.tenant.name}</h1>
          <p className="fleet-meta__user">Signed in as {sessionQuery.data?.user?.email}</p>
        </div>
        <div className="fleet-meta__stats">
          <MetaStat label="Properties" value={fleet.properties.length} />
          <MetaStat label="Live units" value={stats.liveUnits} />
          <MetaStat label="Planned units" value={stats.plannedUnits} />
        </div>
        <div className="fleet-meta__actions">
          <button
            className="button-pill primary"
            onClick={() => {
              void fleetQuery.refetch();
            }}
          >
            Refresh canvas
          </button>
          <button className="button-pill secondary" onClick={redirectToLogout}>
            Sign out
          </button>
        </div>
      </div>

      <ActionBar
        onOpenProperties={() => {
          openPanel("properties");
        }}
        onCreateProperty={() => {
          openPanel("createProperty");
        }}
        onCreateUnit={() => {
          if (canCreateUnit) {
            openPanel("createUnit");
          }
        }}
        onOpenDiscover={() => {
          if (canDiscover) {
            openPanel("discover");
          }
        }}
        onOpenUnitDetails={() => {
          if (selectedUnit) {
            openPanel("unitDetails");
          }
        }}
        hasSelection={Boolean(selectedUnit)}
        canDiscover={canDiscover}
        canCreateUnit={canCreateUnit}
      />

      {panelView.type === "createProperty" ? (
        <FloatingPanel title="New property" onClose={closePanel}>
          <CreatePropertyPanel
            isSubmitting={propertyMutation.isPending}
            error={propertyMutation.error instanceof Error ? propertyMutation.error.message : null}
            onSubmit={(payload) => {
              propertyMutation.mutate(payload);
            }}
          />
        </FloatingPanel>
      ) : null}

      {panelView.type === "createUnit" ? (
        <FloatingPanel title="New planned unit" onClose={closePanel}>
          <CreateUnitPanel
            properties={fleet.properties}
            isSubmitting={plannedUnitMutation.isPending}
            error={
              plannedUnitMutation.error instanceof Error ? plannedUnitMutation.error.message : null
            }
            onSubmit={(payload) => {
              plannedUnitMutation.mutate(payload);
            }}
          />
        </FloatingPanel>
      ) : null}

      {withPanel && <div className="floating-panel-backdrop" onClick={closePanel} />}

      {panelView.type === "properties" ? (
        <FloatingPanel title="Properties" onClose={closePanel}>
          <PropertySummary properties={fleet.properties} />
        </FloatingPanel>
      ) : null}

      {panelView.type === "unitDetails" && selectedUnit ? (
        <FloatingPanel title={selectedUnit.unit.label} onClose={closePanel}>
          <UnitDetailsPanel
            selection={selectedUnit}
            onRequestDiscovery={() => {
              openPanel("discover");
            }}
          />
        </FloatingPanel>
      ) : null}

      {panelView.type === "discover" ? (
        <FloatingPanel title="Discover nearby hardware" onClose={closePanel}>
          <DiscoveryPanel
            devices={discoveryQuery.data?.devices ?? []}
            isLoading={discoveryQuery.isFetching || discoveryQuery.isLoading}
            onRefresh={() => {
              void discoveryQuery.refetch();
            }}
            onActivate={(device) => {
              if (!selectedUnit) {
                return;
              }
              activationMutation.mutate({
                unitId: selectedUnit.unit.id,
                discoveredUnitId: device.id,
                serialNumber: device.serialNumber,
              });
            }}
            canActivate={canDiscover}
            selectedUnit={selectedUnit}
            isActivating={activationMutation.isPending}
            activationError={activationError}
          />
        </FloatingPanel>
      ) : null}
    </div>
  );
}

function summarizeFleet(fleet: { properties: FleetProperty[] }) {
  return fleet.properties.reduce(
    (acc, property) => {
      property.wateringUnits.forEach((unit) => {
        if (unit.lifecycle === "planned") {
          acc.plannedUnits += 1;
        } else {
          acc.liveUnits += 1;
        }
      });
      return acc;
    },
    { plannedUnits: 0, liveUnits: 0 },
  );
}

interface MetaStatProps {
  label: string;
  value: number;
}

function MetaStat({ label, value }: MetaStatProps) {
  return (
    <div className="fleet-meta__stat">
      <p className="fleet-meta__stat-label">{label}</p>
      <p className="fleet-meta__stat-value">{value}</p>
    </div>
  );
}

function PropertySummary({ properties }: { properties: FleetProperty[] }) {
  return (
    <div className="properties-panel">
      {properties.length === 0 ? (
        <p className="properties-panel__empty">
          No properties found for this tenant. Start planning your first layout from the canvas.
        </p>
      ) : (
        properties.map((property) => {
          const totalZones = property.wateringUnits.reduce(
            (acc, unit) => acc + unit.zones.length,
            0,
          );
          const plannedUnits = property.wateringUnits.filter(
            (unit) => unit.lifecycle === "planned",
          ).length;
          const liveUnits = property.wateringUnits.length - plannedUnits;

          return (
            <div key={property.id} className="properties-panel__card">
              <div className="properties-panel__card-header">
                <div>
                  <p className="properties-panel__name">{property.name}</p>
                  <p className="properties-panel__location">
                    {property.location ?? "Location TBD"}
                  </p>
                </div>
                <div className="properties-panel__chips">
                  <span className="properties-panel__chip is-live">Live {liveUnits}</span>
                  <span className="properties-panel__chip is-planned">Planned {plannedUnits}</span>
                </div>
              </div>
              <div className="properties-panel__stats">
                <div>
                  <p className="properties-panel__stat-label">Total units</p>
                  <p className="properties-panel__stat-value">{property.wateringUnits.length}</p>
                </div>
                <div>
                  <p className="properties-panel__stat-label">Zones</p>
                  <p className="properties-panel__stat-value">{totalZones}</p>
                </div>
                <div>
                  <p className="properties-panel__stat-label">Timezone</p>
                  <p className="properties-panel__stat-value">{property.timezone}</p>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

function UnitDetailsPanel({
  selection,
  onRequestDiscovery,
}: {
  selection: UnitSelectionPayload;
  onRequestDiscovery: () => void;
}) {
  const { unit, propertyName } = selection;
  const isPlanned = unit.lifecycle === "planned";

  return (
    <div className="unit-details">
      <div className="unit-details__header">
        <div>
          <p className="unit-details__eyebrow">{propertyName}</p>
          <h3 className="unit-details__title">{unit.label}</h3>
        </div>
        <span className={clsx("unit-details__pill", `is-${unit.lifecycle}`)}>{unit.lifecycle}</span>
      </div>

      <div className="unit-details__grid">
        <DetailStat label="Lifecycle" value={unit.lifecycle} />
        <DetailStat label="Status" value={unit.status} />
        <DetailStat label="Zones" value={unit.zones.length} />
        <DetailStat label="Serial" value={unit.serialNumber ?? "Unassigned"} />
      </div>

      {isPlanned ? (
        <>
          <p className="unit-details__info">
            This node is still in planning mode. Once hardware is nearby, discover and link a live
            watering unit to start collecting telemetry.
          </p>
          <button className="button-pill primary" onClick={onRequestDiscovery}>
            Discover nearby hardware
          </button>
        </>
      ) : (
        <p className="unit-details__info">
          {unit.serialNumber ? (
            <>
              Linked to <strong>{unit.serialNumber}</strong>. Telemetry panels and overrides will
              appear here soon.
            </>
          ) : (
            "This unit is live but does not expose a serial number."
          )}
        </p>
      )}
    </div>
  );
}

function DetailStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="detail-stat">
      <p className="detail-stat__label">{label}</p>
      <p className="detail-stat__value">{value}</p>
    </div>
  );
}

function DiscoveryPanel({
  devices,
  isLoading,
  onRefresh,
  onActivate,
  canActivate,
  selectedUnit,
  isActivating,
  activationError,
}: DiscoveryPanelProps) {
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDeviceId(null);
  }, [devices]);

  const selectedDevice = devices.find((device) => device.id === selectedDeviceId) ?? null;

  return (
    <div className="discovery-panel">
      <p>
        Scan for Silvabyte watering units near{" "}
        <strong>{selectedUnit ? selectedUnit.unit.label : "your planned node"}</strong>.
      </p>
      {!canActivate ? (
        <p className="discovery-panel__note">
          Select a planned unit on the canvas before linking hardware.
        </p>
      ) : (
        <p className="discovery-panel__note">
          Choose a device below and link it to {selectedUnit?.unit.label}.
        </p>
      )}

      <div className="discovery-panel__list">
        {isLoading ? (
          <p className="discovery-panel__note">Scanning for nearby hardware…</p>
        ) : devices.length === 0 ? (
          <p className="discovery-panel__note">
            No hardware discovered yet. Keep the unit powered on and try refreshing.
          </p>
        ) : (
          devices.map((device) => (
            <button
              key={device.id}
              type="button"
              className={clsx("discovery-panel__device", {
                "is-selected": selectedDeviceId === device.id,
              })}
              onClick={() => {
                setSelectedDeviceId(device.id);
              }}
            >
              <div>
                <p className="discovery-panel__device-name">{device.label}</p>
                <p className="discovery-panel__device-serial">{device.serialNumber}</p>
              </div>
              <span className="discovery-panel__signal">{device.signalStrength} dBm</span>
            </button>
          ))
        )}
      </div>

      <div className="discovery-panel__actions">
        <button
          className="button-pill secondary"
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
        >
          Refresh scan
        </button>
        <button
          className="button-pill primary"
          type="button"
          disabled={!canActivate || !selectedDevice || isActivating}
          onClick={() => {
            if (selectedDevice) {
              onActivate(selectedDevice);
            }
          }}
        >
          {isActivating ? "Linking…" : "Link device"}
        </button>
      </div>
      {activationError && <p className="discovery-panel__error">{activationError}</p>}
    </div>
  );
}

function CreatePropertyPanel({
  isSubmitting,
  error,
  onSubmit,
}: {
  isSubmitting: boolean;
  error: string | null;
  onSubmit: (payload: { name: string; location?: string; timezone?: string }) => void;
}) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const defaultTz = useMemo(() => {
    const resolvedZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return typeof resolvedZone === "string" && resolvedZone.length > 0 ? resolvedZone : "UTC";
  }, []);
  const [timezone, setTimezone] = useState(defaultTz);

  const normalizeOptionalText = (value: string) => {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      return;
    }

    const payload: {
      name: string;
      location?: string;
      timezone?: string;
    } = { name: trimmedName };

    const normalizedLocation = normalizeOptionalText(location);
    if (normalizedLocation) {
      payload.location = normalizedLocation;
    }

    const normalizedTimezone = normalizeOptionalText(timezone);
    if (normalizedTimezone) {
      payload.timezone = normalizedTimezone;
    }

    onSubmit(payload);
  };

  return (
    <div className="form-stack">
      <label>
        <span>Name</span>
        <input
          type="text"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
          placeholder="e.g., Mission Greenhouse"
        />
      </label>
      <label>
        <span>Location</span>
        <input
          type="text"
          value={location}
          onChange={(event) => {
            setLocation(event.target.value);
          }}
          placeholder="City, State"
        />
      </label>
      <label>
        <span>Timezone</span>
        <input
          type="text"
          value={timezone}
          onChange={(event) => {
            setTimezone(event.target.value);
          }}
          placeholder="America/Los_Angeles"
        />
      </label>
      {error && <p className="error-text">{error}</p>}
      <button
        className="button-pill primary"
        type="button"
        disabled={!name.trim() || isSubmitting}
        onClick={handleSubmit}
      >
        {isSubmitting ? "Creating…" : "Create property"}
      </button>
    </div>
  );
}

function CreateUnitPanel({
  properties,
  isSubmitting,
  error,
  onSubmit,
}: {
  properties: FleetProperty[];
  isSubmitting: boolean;
  error: string | null;
  onSubmit: (payload: { propertyId: string; label: string }) => void;
}) {
  const initialPropertyId = properties.at(0)?.id ?? "";
  const [propertyId, setPropertyId] = useState(initialPropertyId);
  const [label, setLabel] = useState("");

  useEffect(() => {
    if (propertyId) {
      return;
    }
    const firstProperty = properties.at(0);
    if (firstProperty) {
      setPropertyId(firstProperty.id);
    }
  }, [properties, propertyId]);

  const handleSubmit = () => {
    if (!label.trim() || !propertyId) {
      return;
    }
    onSubmit({ propertyId, label: label.trim() });
  };

  return (
    <div className="form-stack">
      <label>
        <span>Property</span>
        <select
          value={propertyId}
          onChange={(event) => {
            setPropertyId(event.target.value);
          }}
          disabled={properties.length === 0}
        >
          {properties.map((property) => (
            <option key={property.id} value={property.id}>
              {property.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Unit label</span>
        <input
          type="text"
          value={label}
          onChange={(event) => {
            setLabel(event.target.value);
          }}
          placeholder="e.g., GH-NORTH-01"
        />
      </label>
      {error && <p className="error-text">{error}</p>}
      <button
        className="button-pill primary"
        type="button"
        disabled={!label.trim() || !propertyId || isSubmitting}
        onClick={handleSubmit}
      >
        {isSubmitting ? "Creating…" : "Create planned unit"}
      </button>
    </div>
  );
}

interface DiscoveryPanelProps {
  devices: DiscoveredHardware[];
  isLoading: boolean;
  onRefresh: () => void;
  onActivate: (device: DiscoveredHardware) => void;
  canActivate: boolean;
  selectedUnit: UnitSelectionPayload | null;
  isActivating: boolean;
  activationError: string | null;
}

function StatePanel({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <div className="fleet-shell">
      <div className="state-panel">
        <h2>{title}</h2>
        <p>{subtitle}</p>
        {actionLabel ? (
          <button className="button-pill primary" onClick={onAction}>
            {actionLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ActionBar({
  onOpenProperties,
  onCreateProperty,
  onCreateUnit,
  onOpenDiscover,
  onOpenUnitDetails,
  hasSelection,
  canDiscover,
  canCreateUnit,
}: {
  onOpenProperties: () => void;
  onCreateProperty: () => void;
  onCreateUnit: () => void;
  onOpenDiscover: () => void;
  onOpenUnitDetails: () => void;
  hasSelection: boolean;
  canDiscover: boolean;
  canCreateUnit: boolean;
}) {
  return (
    <div className="fleet-action-bar">
      <button type="button" onClick={onOpenProperties}>
        Properties
      </button>
      <button type="button" onClick={onCreateProperty}>
        Add property
      </button>
      <button type="button" onClick={onCreateUnit} disabled={!canCreateUnit}>
        Add planned unit
      </button>
      <button type="button" onClick={onOpenDiscover} disabled={!canDiscover}>
        Discover devices
      </button>
      <button type="button" onClick={onOpenUnitDetails} disabled={!hasSelection}>
        Unit details
      </button>
    </div>
  );
}

function FloatingPanel({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="floating-panel">
      <div className="floating-panel__header">
        <h3>{title}</h3>
        <button className="floating-panel__close" onClick={onClose} aria-label="Close panel">
          &times;
        </button>
      </div>
      <div className="floating-panel__body">{children}</div>
    </div>
  );
}

type PanelType = "properties" | "unitDetails" | "discover" | "createProperty" | "createUnit";
type PanelView = { type: "none" } | { type: PanelType };

function redirectToLogin() {
  window.location.href = "/auth/workos/login?returnTo=/fleet";
}

function redirectToLogout() {
  window.location.href = "/auth/workos/logout";
}

function isUnauthorized(error: unknown): error is ApiError {
  return Boolean(
    error && typeof error === "object" && "status" in error && (error as ApiError).status === 401,
  );
}
