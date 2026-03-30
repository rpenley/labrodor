import * as pulumi from "@pulumi/pulumi";
import * as proxmoxve from "@muhlba91/pulumi-proxmoxve";
import { HomelabConfig, PlannedNode } from "../types";

export interface VmBuildResult {
  node: PlannedNode;
  vm?: proxmoxve.vm.VirtualMachine;
}

export function buildVm(
  name: string,
  node: PlannedNode,
  homelab: HomelabConfig,
  provider: proxmoxve.Provider,
  parent?: pulumi.Resource,
): VmBuildResult {
  if (!node.templateVmId) {
    pulumi.log.warn(`Skipping ${name}: no template VM ID configured for this appliance.`);
    return { node };
  }

  const sshKeys = homelab.proxmox.sshPublicKey ? [homelab.proxmox.sshPublicKey] : undefined;

  const vm = new proxmoxve.vm.VirtualMachine(name, {
    name: node.name,
    nodeName: homelab.proxmox.nodeName,
    description: node.description,
    started: true,
    onBoot: true,
    clone: {
      nodeName: homelab.proxmox.nodeName,
      vmId: node.templateVmId,
      full: true,
    },
    cpu: {
      cores: node.cores,
      sockets: 1,
      type: "host",
    },
    memory: {
      dedicated: node.memoryMb,
    },
    agent: {
      enabled: true,
      trim: true,
      type: "virtio",
    },
    disks: [
      {
        interface: "scsi0",
        datastoreId: homelab.proxmox.datastoreId,
        size: node.diskGb,
        fileFormat: "qcow2",
      },
    ],
    networkDevices: [
      {
        bridge: homelab.proxmox.lanBridge,
        model: "virtio",
      },
    ],
    operatingSystem: {
      type: "l26",
    },
    initialization: {
      type: "nocloud",
      datastoreId: homelab.proxmox.datastoreId,
      dns: {
        domain: homelab.network.domain,
        servers: homelab.network.dnsServers,
      } as any,
      ipConfigs: [
        {
          ipv4: {
            address: "dhcp",
          },
        },
      ],
      userAccount: {
        username: "lab",
        keys: sshKeys,
      },
    } as any,
  } as any, { provider, parent });

  return { node, vm };
}
