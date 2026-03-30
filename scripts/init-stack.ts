import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import {
  DevelopmentProfile,
  HomelabConfig,
  StorageMode,
} from "../src/types";

const rl = createInterface({ input, output });

async function ask(question: string, fallback?: string): Promise<string> {
  const suffix = fallback ? ` [${fallback}]` : "";
  const answer = (await rl.question(`${question}${suffix}: `)).trim();
  return answer || fallback || "";
}

async function askYesNo(question: string, fallback = true): Promise<boolean> {
  const marker = fallback ? "Y/n" : "y/N";
  const answer = (await rl.question(`${question} [${marker}]: `)).trim().toLowerCase();

  if (!answer) {
    return fallback;
  }

  return answer === "y" || answer === "yes";
}

async function askNumber(question: string, fallback?: number): Promise<number> {
  while (true) {
    const raw = await ask(question, fallback?.toString());
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
    output.write("Please enter a whole number.\n");
  }
}

async function askChoice<T extends string>(question: string, options: readonly T[], fallback: T): Promise<T> {
  while (true) {
    const raw = (await ask(`${question} (${options.join("/")})`, fallback)).toLowerCase();
    if (options.includes(raw as T)) {
      return raw as T;
    }
    output.write(`Please choose one of: ${options.join(", ")}\n`);
  }
}

function yamlValue(value: unknown, depth = 0): string {
  const indent = "  ".repeat(depth);

  if (Array.isArray(value)) {
    return value.length === 0
      ? "[]"
      : `\n${value.map((item) => `${indent}- ${yamlScalar(item)}`).join("\n")}`;
  }

  if (value && typeof value === "object") {
    return `\n${Object.entries(value)
      .filter(([, inner]) => inner !== undefined)
      .map(([key, inner]) => `${indent}${key}:${yamlValue(inner, depth + 1)}`)
      .join("\n")}`;
  }

  return ` ${yamlScalar(value)}`;
}

function yamlScalar(value: unknown): string {
  if (typeof value === "boolean" || typeof value === "number") {
    return String(value);
  }

  if (value === undefined || value === null || value === "") {
    return "\"\"";
  }

  return JSON.stringify(String(value));
}

function renderStackYaml(projectName: string, config: HomelabConfig): string {
  return [
    "config:",
    `  ${projectName}:homelab:${yamlValue(config, 2)}`,
    "",
  ].join("\n");
}

async function main(): Promise<void> {
  const stack = process.argv[2] || "dev";
  const repoRoot = process.cwd();
  const stackFile = path.join(repoRoot, `Pulumi.${stack}.yaml`);

  output.write(`Creating stack config for '${stack}'.\n\n`);

  const endpoint = await ask("Proxmox API endpoint", "https://proxmox.local:8006/api2/json");
  const username = await ask("Proxmox username", "root@pam");
  const nodeName = await ask("Primary Proxmox node name", "pve");
  const insecureTls = await askYesNo("Allow insecure TLS for the Proxmox API?", true);
  const datastoreId = await ask("Primary datastore ID", "local-lvm");
  const lanBridge = await ask("Which Proxmox bridge connects to the LAN", "vmbr0");
  const domain = await ask("Local DNS domain", "lab.local");
  const dnsServersRaw = await ask("DNS servers for guests (comma separated)", "1.1.1.1,8.8.8.8");
  const sshPublicKey = await ask("SSH public key for the default lab user", "");
  const linuxTemplate = await askNumber("Base Linux cloud-init template VMID", 9000);

  const storageMode = await askChoice<StorageMode>(
    "Storage choice",
    ["existing", "truenas", "omv"],
    "existing",
  );

  const existingStorageDescription = storageMode === "existing"
    ? await ask("Existing storage description", "NAS already provisioned elsewhere")
    : undefined;

  const storageVmCores = storageMode !== "existing"
    ? await askNumber("Storage VM cores", 4)
    : undefined;

  const storageVmMemoryMb = storageMode !== "existing"
    ? await askNumber("Storage VM memory in MiB", 8192)
    : undefined;

  const piholeEnabled = await askYesNo("Add Pi-hole?", true);
  const developmentEnabled = await askYesNo("Add a development-oriented host?", true);
  const developmentProfile = developmentEnabled
    ? await askChoice<DevelopmentProfile>(
      "Development host profile",
      ["linux", "gitlab", "gitea", "forgejo"],
      "linux",
    )
    : "none";

  const truenasTemplate = storageMode === "truenas"
    ? await askNumber("TrueNAS template VMID", linuxTemplate)
    : undefined;

  const omvTemplate = storageMode === "omv"
    ? await askNumber("OpenMediaVault template VMID", linuxTemplate)
    : undefined;

  const gitlabTemplate = developmentProfile === "gitlab"
    ? await askNumber("GitLab template VMID", linuxTemplate)
    : undefined;

  const giteaTemplate = developmentProfile === "gitea"
    ? await askNumber("Gitea template VMID", linuxTemplate)
    : undefined;

  const forgejoTemplate = developmentProfile === "forgejo"
    ? await askNumber("Forgejo template VMID", linuxTemplate)
    : undefined;

  const dnsServers = dnsServersRaw.split(",").map((item) => item.trim()).filter(Boolean);

  const config: HomelabConfig = {
    proxmox: {
      endpoint,
      username,
      nodeName,
      insecureTls,
      datastoreId,
      lanBridge,
      sshPublicKey: sshPublicKey || undefined,
      templates: {
        linux: linuxTemplate,
        truenas: truenasTemplate,
        omv: omvTemplate,
        gitlab: gitlabTemplate,
        gitea: giteaTemplate,
        forgejo: forgejoTemplate,
      },
    },
    network: {
      domain,
      dnsServers,
    },
    storage: {
      mode: storageMode,
      existingDescription: existingStorageDescription,
      vmCores: storageVmCores,
      vmMemoryMb: storageVmMemoryMb,
    },
    pihole: {
      enabled: piholeEnabled,
    },
    development: {
      enabled: developmentEnabled,
      profile: developmentProfile,
    },
  };

  await mkdir(repoRoot, { recursive: true });
  await writeFile(stackFile, renderStackYaml("labrodor", config), "utf8");

  output.write(`\nWrote ${stackFile}\n`);
  output.write("Next:\n");
  output.write(`  pulumi stack init ${stack}\n`);
  output.write(`  export LABRODOR_PROXMOX_API_TOKEN=...\n`);
  output.write(`  pulumi preview -s ${stack}\n`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await rl.close();
  });
