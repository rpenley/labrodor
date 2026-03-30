import * as pulumi from "@pulumi/pulumi";
import * as proxmoxve from "@muhlba91/pulumi-proxmoxve";
import { buildVm, VmBuildResult } from "./base-vm";
import { HomelabConfig, PlannedNode } from "../types";

export function createPiHole(
  homelab: HomelabConfig,
  provider: proxmoxve.Provider,
  parent?: pulumi.Resource,
): VmBuildResult | undefined {
  if (!homelab.pihole.enabled) {
    return undefined;
  }

  const node: PlannedNode = {
    name: "pihole",
    kind: "service",
    description: "Pi-hole service VM managed by labrodor.",
    templateVmId: homelab.proxmox.templates.linux,
    cores: 1,
    memoryMb: 1024,
    diskGb: 12,
  };

  return buildVm("pihole", node, homelab, provider, parent);
}
