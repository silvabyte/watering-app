import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import type { MouseEventHandler } from "react";

import { FleetCanvas } from "./components/FleetCanvas";
import { fetchFleet, fetchSession } from "./treatyClient";
import type { ApiError, FleetProperty } from "./types";

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <FleetApp />
    </QueryClientProvider>
  );
}

function FleetApp() {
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
        onAction={() => void sessionQuery.refetch()}
      />
    );
  }

  if (fleetQuery.isLoading || !fleetQuery.data) {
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
        onAction={() => void fleetQuery.refetch()}
      />
    );
  }

  const fleet = fleetQuery.data;

  return (
    <div className="fleet-shell">
      <header className="fleet-header">
        <div>
          <p className="fleet-eyebrow">Fleet Manager</p>
          <h1>{fleet.tenant.name}</h1>
          <p>Signed in as {sessionQuery.data?.user?.email}</p>
        </div>

        <div className="fleet-header-actions">
          <button
            className="primary"
            onClick={() => {
              void fleetQuery.refetch();
            }}
          >
            Refresh canvas
          </button>
          <button className="secondary" onClick={redirectToLogout}>
            Sign out
          </button>
        </div>
      </header>

      <div className="fleet-content">
        <div className="fleet-canvas-panel">
          <FleetCanvas fleet={fleet} />
        </div>
        <aside className="fleet-sidebar">
          <PropertySummary properties={fleet.properties} />
        </aside>
      </div>
    </div>
  );
}

function PropertySummary({ properties }: { properties: FleetProperty[] }) {
  return (
    <div>
      <div className="sidebar-section">
        <h3 className="sidebar-title">Properties</h3>
        {properties.map((property) => {
          const totalZones = property.wateringUnits.reduce(
            (acc, unit) => acc + unit.zones.length,
            0,
          );
          const activeUnits = property.wateringUnits.filter(
            (unit) => unit.status === "watering",
          ).length;

          return (
            <div key={property.id} className="property-card">
              <p>
                <strong>{property.name}</strong>
              </p>
              <p>{property.location ?? "Location TBD"}</p>
              <p>
                Units: <strong>{property.wateringUnits.length}</strong> · Active:{" "}
                <strong>{activeUnits}</strong>
              </p>
              <p>
                Zones: <strong>{totalZones}</strong>
              </p>
            </div>
          );
        })}
        {properties.length === 0 && <p>No properties found for this tenant.</p>}
      </div>
    </div>
  );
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
        {actionLabel ? <button onClick={onAction}>{actionLabel}</button> : null}
      </div>
    </div>
  );
}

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
