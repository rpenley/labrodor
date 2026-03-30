export type StorageMode = "existing" | "truenas" | "omv";
export type DevelopmentProfile = "none" | "linux" | "gitlab" | "gitea" | "forgejo";

export interface TemplateCatalog {
  linux: number;
  truenas?: number;
  omv?: number;
  gitlab?: number;
  gitea?: number;
  forgejo?: number;
}

export interface ProxmoxConfig {
  endpoint: string;
  username: string;
  nodeName: string;
  insecureTls?: boolean;
  datastoreId: string;
  lanBridge: string;
  sshPublicKey?: string;
  templates: TemplateCatalog;
}

export interface NetworkConfig {
  domain: string;
  dnsServers: string[];
}

export interface StorageConfig {
  mode: StorageMode;
  existingDescription?: string;
  vmCores?: number;
  vmMemoryMb?: number;
}

export interface PiHoleConfig {
  enabled: boolean;
}

export interface DevelopmentConfig {
  enabled: boolean;
  profile: DevelopmentProfile;
}

export interface HomelabConfig {
  proxmox: ProxmoxConfig;
  network: NetworkConfig;
  storage: StorageConfig;
  pihole: PiHoleConfig;
  development: DevelopmentConfig;
}

export interface PlannedNode {
  name: string;
  kind: "storage" | "service" | "development";
  description: string;
  templateVmId?: number;
  cores: number;
  memoryMb: number;
  diskGb: number;
}
