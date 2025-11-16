import type { NodeProps } from "reactflow";

interface PropertyNodeData {
  name: string;
  location: string | null;
  timezone: string;
}

export function PropertyNode({ data }: NodeProps<PropertyNodeData>) {
  return (
    <div className="property-node">
      <p className="property-node__eyebrow">Property</p>
      <p className="property-node__name">{data.name}</p>
      <p className="property-node__location">{data.location ?? "Location TBD"}</p>
      <p className="property-node__timezone">{data.timezone}</p>
    </div>
  );
}
