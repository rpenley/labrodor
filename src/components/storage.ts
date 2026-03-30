import * as pulumi from "@pulumi/pulumi";
import * as proxmoxve from "@muhlba91/pulumi-proxmoxve";
import { buildVm, VmBuildResult } from "./base-vm";
import { HomelabConfig, PlannedNode } from "../types";

export function createStorageNode(
  homelab: HomelabConfig,
  provider: proxmoxve.Provider,
  parent?: pulumi.Resource,
): VmBuildResult | undefined {
  if (homelab.storage.mode === "existing") {
    return undefined;
  }

  const templateVmId = homelab.storage.mode === "truenas"
    ? homelab.proxmox.templates.truenas
    : homelab.proxmox.templates.omv;

  const node: PlannedNode = {
    name: homelab.storage.mode === "truenas" ? "truenas-storage" : "omv-storage",
    kind: "storage",
    description: homelab.storage.mode === "truenas"
      ? "TrueNAS storage appliance managed by labrodor."
      : "OpenMediaVault storage appliance managed by labrodor.",
    templateVmId,
    cores: homelab.storage.vmCores ?? 4,
    memoryMb: homelab.storage.vmMemoryMb ?? 8192,
    diskGb: 64,
  };

  return buildVm(node.name, node, homelab, provider, parent);
}
