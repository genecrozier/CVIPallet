# CANopen Master Control - LabWindows/CVI Style GUI

## Overview
A web-based industrial control GUI that simulates a LabWindows/CVI interface for CANopen communication. Features real-time motor drive simulation with CAN bus monitoring, scope visualization, and device configuration management.

## Recent Changes
- 2026-02-07: Initial prototype with CVI-style components (knobs, LEDs, segment displays, scope charts)
- 2026-02-07: Full-stack conversion with PostgreSQL backend for device configs, CAN message logging, and scope snapshots

## Project Architecture
- **Frontend**: React + Vite + Tailwind v4 + shadcn/ui components
- **Backend**: Express.js with Drizzle ORM
- **Database**: PostgreSQL (Neon-backed via Replit)
- **Routing**: wouter (frontend), Express (backend API)

### Key Directories
- `client/src/components/cvi/` - Custom LabWindows/CVI-style components (knob, LED, segment display, scope chart, CAN monitor, toggle switch)
- `client/src/pages/dashboard.tsx` - Main dashboard page
- `server/routes.ts` - API routes (configs, CAN messages, scope snapshots)
- `server/storage.ts` - Database storage interface using Drizzle
- `shared/schema.ts` - Data model (deviceConfigs, canMessages, scopeSnapshots)

### API Routes
- `GET/POST /api/configs` - Device configurations CRUD
- `GET/POST/DELETE /api/configs/:id/messages` - CAN message log per config
- `GET/POST /api/configs/:id/snapshots` - Scope data snapshots
- `DELETE /api/snapshots/:id` - Delete individual snapshot

## User Preferences
- Industrial/skeuomorphic design aesthetic (LabWindows/CVI style)
- Dark CRT-style scope displays with green phosphor
- Beveled 3D buttons and inset panels
