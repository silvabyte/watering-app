import { describe, expect, it } from "vitest";

import { listDiscoveredHardware, resolveSerialFromDiscovery } from "../http/hardware/discovery";

describe("hardware discovery helpers", () => {
  it("returns a stable list of discovered devices", () => {
    const devices = listDiscoveredHardware();
    expect(devices.length).toBeGreaterThan(0);
    const serials = devices.map((device) => device.serialNumber);
    expect(new Set(serials).size).toBe(serials.length);
  });

  it("resolves a serial number for known discoveries", () => {
    const devices = listDiscoveredHardware();
    const device = devices.at(0);
    expect(device).toBeDefined();
    if (!device) {
      throw new Error("Expected at least one discovered device");
    }
    expect(resolveSerialFromDiscovery(device.id)).toBe(device.serialNumber);
  });

  it("returns null for unknown discovery ids", () => {
    expect(resolveSerialFromDiscovery("unknown-device")).toBeNull();
    expect(resolveSerialFromDiscovery()).toBeNull();
  });
});
