# labrodor

`labrodor` is a Pulumi + TypeScript skeleton for standing up a practical homelab on top of a clean Proxmox VE install.

The intent is to start with a small interactive questionnaire, generate a typed Pulumi stack config, and then let the Pulumi program compose a few opinionated building blocks:

- LAN-connected service placement
- storage appliance choice
- Pi-hole
- development services and hosts

This is intentionally a skeleton rather than a finished platform. It is meant to give you a strong starting point for iterating on your own preferred homelab topology.

## Current Scope

The bootstrap script currently asks about:

- which Proxmox bridge connects to the LAN
- which DNS servers guests should use
- whether you already have storage or want TrueNAS or OpenMediaVault
- if storage should be deployed, how much CPU and memory it should get
- whether you want Pi-hole
- whether you want a development-oriented host and whether that should target GitLab, Gitea, Forgejo, or a general Linux box with utilities

The Pulumi side currently does three useful things:

- validates and loads typed stack config
- wires up a Proxmox provider
- creates placeholder VM declarations for selected appliances when matching template VM IDs are available

Application-specific bootstrapping inside those VMs is still left as a follow-up step.

## Prerequisites

- Node.js 20+
- Pulumi CLI
- a reachable Proxmox VE host
- one or more cloud-init-ready VM templates in Proxmox

## Provider Notes

This repo uses the Pulumi Proxmox VE provider:

- Pulumi Registry: <https://www.pulumi.com/registry/packages/proxmoxve/>
- Provider package: `@muhlba91/pulumi-proxmoxve`

Authentication is read from environment variables rather than written into stack YAML.

Set one of:

```bash
export LABRODOR_PROXMOX_API_TOKEN="your-token-value"
```

or:

```bash
export LABRODOR_PROXMOX_PASSWORD="your-password"
```

You will also need a username in stack config. For token auth, use the matching user or token owner.

## Quick Start

Install dependencies:

```bash
npm install
```

Generate a stack config interactively:

```bash
npm run init -- dev
```

Preview the plan:

```bash
pulumi stack init dev
pulumi preview -s dev
```

Apply it:

```bash
pulumi up -s dev
```

## Template Expectations

The current skeleton assumes you already have Proxmox VM templates for the images you want to clone from. At minimum, a Linux cloud-init template is expected.

Optional dedicated templates can also be provided for:

- TrueNAS
- OpenMediaVault
- GitLab
- Gitea
- Forgejo

If a dedicated template is not configured, the skeleton falls back to the general Linux template where that makes sense.

All VMs default to the Proxmox CPU type `host`.

## Repo Layout

```text
scripts/init-stack.ts      interactive questionnaire that writes Pulumi.<stack>.yaml
src/index.ts               Pulumi entry point
src/config.ts              typed config loader and validator
src/types.ts               homelab configuration types
src/components/            high-level appliance/service skeletons
```

## Next Steps

Reasonable next iterations:

- add cloud-init snippets per appliance
- model VLANs and multiple bridges in more detail
- add LXC-based service options where VMs are overkill
- support cluster-aware placement
- separate stateful and stateless workloads more explicitly
- expose more knobs for CPU, RAM, disk, and backup policy
