import * as pulumi from "@pulumi/pulumi";
import { HomelabConfig } from "./types";

function fail(message: string): never {
  throw new pulumi.RunError(`labrodor config error: ${message}`);
}

export function loadHomelabConfig(): HomelabConfig {
  const config = new pulumi.Config();
  const homelab = config.requireObject<HomelabConfig>("homelab");

  if (!homelab.proxmox.endpoint) fail("proxmox.endpoint is required");
  if (!homelab.proxmox.username) fail("proxmox.username is required");
  if (!homelab.proxmox.nodeName) fail("proxmox.nodeName is required");
  if (!homelab.proxmox.datastoreId) fail("proxmox.datastoreId is required");
  if (!homelab.proxmox.lanBridge) fail("proxmox.lanBridge is required");
  if (!homelab.proxmox.templates?.linux) fail("proxmox.templates.linux is required");
  if (!homelab.network.domain) fail("network.domain is required");

  if (!homelab.network.dnsServers || homelab.network.dnsServers.length === 0) {
    fail("network.dnsServers must contain at least one server");
  }

  if (homelab.storage.mode !== "existing") {
    if (!homelab.storage.vmCores || homelab.storage.vmCores < 1) {
      fail("storage.vmCores must be set to a positive integer when storage.mode is not 'existing'");
    }
    if (!homelab.storage.vmMemoryMb || homelab.storage.vmMemoryMb < 512) {
      fail("storage.vmMemoryMb must be set to a sensible value when storage.mode is not 'existing'");
    }
  }

  return homelab;
}
