export interface DiscoveredHardware {
  id: string;
  label: string;
  serialNumber: string;
  signalStrength: number;
}

const STUB_DISCOVERED_DEVICES: DiscoveredHardware[] = [
  {
    id: "hw-demo-01",
    label: "Silvabyte Sprinkler A",
    serialNumber: "SB-A-001",
    signalStrength: -42,
  },
  {
    id: "hw-demo-02",
    label: "Silvabyte Sprinkler B",
    serialNumber: "SB-B-009",
    signalStrength: -55,
  },
  {
    id: "hw-demo-03",
    label: "Silvabyte Rooftop Node",
    serialNumber: "SB-R-104",
    signalStrength: -61,
  },
];

export function listDiscoveredHardware(): DiscoveredHardware[] {
  return STUB_DISCOVERED_DEVICES;
}

export function resolveSerialFromDiscovery(discoveredUnitId?: string | null) {
  if (!discoveredUnitId) {
    return null;
  }

  const device = STUB_DISCOVERED_DEVICES.find((candidate) => candidate.id === discoveredUnitId);
  return device?.serialNumber ?? null;
}

