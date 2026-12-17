---
title: Live demos
description: Try real Carta business applications directly in your browser with an embedded PostgreSQL database.
---
Try real applications built with Carta directly in your browser before installing anything on your computer. Each demo runs the full Carta API, permissions, and PostgreSQL database inside your browser tab using PGlite, so your changes stay private to your browser and survive reloads.

## ColdChain Hub

Cold-storage facility operations app covering storage zone hierarchies, refrigeration units, temperature compliance readings, scheduled inspections, maintenance tickets with line-item totals, and a public excursion alarm portal with a triage desk.

- [Launch ColdChain Hub demo](https://coldchain.carta.southneuhof.tech/)
- [Browse the ColdChain Hub source code on GitHub](https://github.com/southneuhof/carta-sample/tree/main/coldchain-hub)

### What to try inside the demo

Authentication is turned off in the demo, so you land directly inside the app with no login step. Wait a few seconds on initial load while PostgreSQL initializes inside your browser.

1. Browse **Storage Zones**, **Refrigeration Units**, **Temperature Readings**, **Inspections**, **Maintenance Tickets**, and **Alarm Triage** in the left navigation.
2. Open **Demo controls** in the bottom-right corner and select **Public alarm form** to submit a new excursion alarm without signing in, then return to **Alarm Triage** and convert or dismiss it.
3. Reload the page to confirm your new records stay saved in your browser's local database.
4. Open **Demo controls** and switch between built-in personas to see Carta's real role-based permissions update the navigation and allowed actions.

| Persona | Role | What they can access |
| --- | --- | --- |
| `admin@example.com` | Administrator | Full access to facility, response, and user and role settings |
| `diego.ramos@coldchain.local` | Facility Technician | Storage zones, refrigeration units, and maintenance tickets |
| `maya.chen@coldchain.local` | Compliance Inspector | Storage zones, units, temperature readings, and inspections |
| `priya.patel@coldchain.local` | Response Coordinator | Refrigeration units, alarm triage, and maintenance tickets |

Select **Reset demo** inside **Demo controls** anytime to wipe your browser database and restore the initial sample records.

Ready to build your own app? Follow [Get started](/docs/).
