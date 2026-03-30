import * as pulumi from "@pulumi/pulumi";
import * as proxmoxve from "@muhlba91/pulumi-proxmoxve";
import { buildVm, VmBuildResult } from "./base-vm";
import { HomelabConfig, PlannedNode } from "../types";

export function createDevelopmentHost(
  homelab: HomelabConfig,
  provider: proxmoxve.Provider,
  parent?: pulumi.Resource,
): VmBuildResult | undefined {
  if (!homelab.development.enabled || homelab.development.profile === "none") {
    return undefined;
  }

  const profile = homelab.development.profile;

  const templateVmId = profile === "gitlab"
    ? homelab.proxmox.templates.gitlab ?? homelab.proxmox.templates.linux
    : profile === "gitea"
      ? homelab.proxmox.templates.gitea ?? homelab.proxmox.templates.linux
      : profile === "forgejo"
        ? homelab.proxmox.templates.forgejo ?? homelab.proxmox.templates.linux
        : homelab.proxmox.templates.linux;

  const node: PlannedNode = {
    name: profile === "linux" ? "dev-linux" : `dev-${profile}`,
    kind: "development",
    description: profile === "linux"
      ? "General-purpose Linux development host managed by labrodor."
      : `${profile} development appliance managed by labrodor.`,
    templateVmId,
    cores: profile === "gitlab" ? 4 : 2,
    memoryMb: profile === "gitlab" ? 8192 : 4096,
    diskGb: profile === "linux" ? 32 : 64,
  };

  return buildVm(node.name, node, homelab, provider, parent);
}
