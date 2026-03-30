import * as pulumi from "@pulumi/pulumi";
import * as proxmoxve from "@muhlba91/pulumi-proxmoxve";
import { loadHomelabConfig } from "./config";
import { PlannedNode } from "./types";
import { createStorageNode } from "./components/storage";
import { createPiHole } from "./components/pihole";
import { createDevelopmentHost } from "./components/development";

const homelab = loadHomelabConfig();

const password = process.env.LABRODOR_PROXMOX_PASSWORD;
const apiToken = process.env.LABRODOR_PROXMOX_API_TOKEN;

if (!password && !apiToken) {
  throw new pulumi.RunError(
    "Set LABRODOR_PROXMOX_API_TOKEN or LABRODOR_PROXMOX_PASSWORD before running Pulumi.",
  );
}

const provider = new proxmoxve.Provider("proxmox", {
  endpoint: homelab.proxmox.endpoint,
  username: homelab.proxmox.username,
  password,
  apiToken,
  insecure: homelab.proxmox.insecureTls ?? false,
} as any);

const plannedNodes: PlannedNode[] = [];
const provisionedNames: pulumi.Output<string>[] = [];

for (const result of [
  createStorageNode(homelab, provider),
  createPiHole(homelab, provider),
  createDevelopmentHost(homelab, provider),
]) {
  if (!result) {
    continue;
  }

  plannedNodes.push(result.node);

  if (result.vm) {
    provisionedNames.push(result.vm.name);
  }
}

export const summary = {
  proxmoxNode: homelab.proxmox.nodeName,
  datastoreId: homelab.proxmox.datastoreId,
  lanBridge: homelab.proxmox.lanBridge,
  storageMode: homelab.storage.mode,
  piholeEnabled: homelab.pihole.enabled,
  developmentProfile: homelab.development.profile,
};

export const plan = plannedNodes.map((node) => ({
  name: node.name,
  kind: node.kind,
  templateVmId: node.templateVmId ?? null,
  size: `${node.cores} vCPU / ${node.memoryMb} MiB / ${node.diskGb} GiB`,
  description: node.description,
}));

export const provisioned = provisionedNames;
