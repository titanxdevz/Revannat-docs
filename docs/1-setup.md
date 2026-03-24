---
icon: gear
title: Setup Guide
order: 2
---

# Setup Guide

This guide covers the full configuration sequence for Revanant. Security modules carry strict access requirements and server conditions that must be satisfied before deployment. Read each section carefully before running any commands.

---

## Antinuke

The Antinuke module monitors all privileged administrative actions in real time. When a configured threshold is crossed — mass bans, channel deletions, role modifications, webhook creation — Revanant executes the assigned punishment immediately and locks the affected permissions.

### Prerequisites

Two conditions must be met before the Antinuke dashboard becomes accessible:

!!! note Minimum Member Count
The server must have at least **50 members**. This restriction exists to prevent false-positive lockdowns in development or staging environments.
!!!

!!! note Access Restriction
Only the **Server Owner** and explicitly designated **Extra Owners** can access or modify Antinuke configuration. Users with Administrator permissions but without designated ownership status are blocked from this dashboard by design.
!!!

### Step 1 — Open the Configuration Panel

```
-antinuke setup
```

The panel presents each action category individually. For each, you assign a punishment — **Strip Roles**, **Kick**, **Ban**, or **Quarantine** — and set the threshold that triggers it. Changes are applied immediately on save.

### Step 2 — Add Trusted Administrators to the Whitelist

Any administrator who performs legitimate bulk operations must be whitelisted before Antinuke is enabled. Failure to do so will result in those users being flagged and actioned.

```
-whitelist add @user
```

The whitelist should be treated as a privileged access list. Keep it minimal and review it regularly — a compromised whitelisted account bypasses all Antinuke protections entirely.

!!! warning Role Hierarchy
Revanant's role must be positioned above every user it may need to action. If a target user's highest role is equal to or above Revanant's role, the punishment will not execute. Position the Revanant role at or near the top of the hierarchy before enabling any modules.
!!!

---

## Auto-Moderation

The auto-moderation engine intercepts rule-violating messages at the point of transmission. Filtered content is removed before it is rendered to any member. All processing is handled internally — no external services or webhooks are involved.

### Supported Filters

| Filter | Trigger Condition |
|---|---|
| **Anti-Link** | Blocks all `http-https` URLs. Excludes Spotify, Tenor, and Giphy by default. |
| **Anti-Invite** | Blocks Discord invite patterns (`discord.gg`, `discord.io`, `dsc.gg`, etc.). |
| **Anti-Caps** | Triggers on messages over 20 characters where more than 70% are uppercase. |
| **Anti-Mass Mention** | Blocks messages containing more than 4 user or role mentions. |
| **Anti-Emoji Spam** | Blocks messages containing more than 5 emojis. |
| **Anti-Spam** | Triggers when a single user sends more than 5 messages within a 3-second window. |

### Step 1 — Open the Auto-Mod Dashboard

```
-automod
```

Each filter is toggled independently. Disabled filters are still listed in the dashboard for reference.

### Step 2 — Assign Punishments

Each filter can be mapped to one of the following actions, applied automatically on violation:

| Action | Behavior |
|---|---|
| **Delete** | Silently removes the offending message. No notification is sent. |
| **Timeout** | Removes the message and issues a 10-minute timeout. |
| **Kick** | Removes the message and ejects the user from the server. |
| **Ban** | Removes the message and permanently bans the user. |

Punishments are configured per filter. A user violating Anti-Spam can receive a different action than one triggering Anti-Invite.

!!! info Audit Logging
Automod actions are silent in public channels by default. Full infraction records — including the intercepted content, the filter triggered, and the action taken — are written to the configured logging channel. Set one via `-logging` before enabling filters, otherwise violations will not be recorded.
!!!

---

## Management Modules

Once the security layer is active and verified, deploy Revanant's server management modules. Each must be explicitly initialized — nothing is enabled by default.

**Welcomer** — Sends a canvas-rendered welcome card to new members on join. Supports custom backgrounds, text positioning, and avatar styling.

```
-greet setup
```

**Ticket System** — Creates a category-based support system. Tickets are closed with a full transcript attached, exportable as an HTML file. No third-party service required.

```
-ticket setup
```