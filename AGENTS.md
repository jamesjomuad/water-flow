# AGENTS.md — WaterFlow

## 1. Project Overview

WaterFlow is an Android-first mobile application for monitoring and controlling an automatic water transfer system.

The system transfers water from a ground-level storage tank to an elevated storage tank using an ESP32 controller.

### Hardware specifications

- Pump: 24V DC
- Pump power: 120W
- Pump current: 5A
- Ground tank capacity: 1,000 liters
- Elevated tank capacity: 1,000 liters
- Water-level sensors: Float switches only
- Elevated tank automatic stop threshold: 90%

### Current development stage

The application is currently in the UI development and simulation stage.

- No physical ESP32 connection yet.
- No physical pump control.
- No actual tank sensors.
- Device readings must use simulated data.
- The application should eventually communicate with an ESP32 over the local network.

---

## 2. Technology Stack

Use the following technologies:

- Expo
- React Native
- JavaScript (ESM)
- PanelUI (`panelui-native`)
- Expo Router, if already configured
- npm

### Strict requirements

- JavaScript only.
- Do not introduce TypeScript.
- Do not create `.ts` or `.tsx` files.
- Do not migrate the project to another framework.
- Maintain Expo Go compatibility whenever possible.
- Avoid unnecessary dependencies.
- Do not introduce a backend, cloud database, authentication service, or remote API unless explicitly requested.

---

## 3. Mandatory UI Framework: PanelUI

**PanelUI is the primary and required UI component library for this project.**

Official documentation:

https://panelui.dev/docs/components

Installation documentation:

https://panelui.dev/docs/installation

### Mandatory rules

1. Always check the installed PanelUI version and its official documentation before implementing UI components.
2. Use existing PanelUI components for buttons, cards, inputs, dialogs, menus, tabs, switches, badges, typography, and other supported UI elements.
3. Prefer PanelUI components over equivalent React Native components.
4. Do not recreate a component using custom JSX and styles when PanelUI already provides an appropriate component.
5. Do not introduce another UI component library.
6. Do not use components from a different UI framework as substitutes for PanelUI.
7. Use PanelUI's documented APIs, props, variants, and composition patterns.
8. Use PanelUI's provider and theme configuration as documented.
9. Follow PanelUI's recommended import paths and import only the components needed.
10. Do not invent PanelUI component names, props, or APIs.

### Component selection priority

When implementing any UI:

1. Look for an existing PanelUI component that fulfills the requirement.
2. Check whether PanelUI supports the required variants or composition.
3. Use PanelUI components with custom styling only where supported.
4. Use React Native built-in components only when PanelUI has no suitable equivalent or when native behavior is necessary.
5. If a custom component is unavoidable, keep it reusable and explain why PanelUI cannot fulfill the requirement.

### Important

React Native primitives such as `View`, `Text`, `Pressable`, and `ScrollView` must not automatically become the default UI implementation.

PanelUI should be the first choice for user-facing interface elements.

Do not use raw `StyleSheet` styling to recreate PanelUI components.

---

## 4. Styling and Design System

Create a consistent visual language throughout the application.

### Design principles

- Modern, clean IoT dashboard aesthetic.
- Mobile-first Android layout.
- Clear information hierarchy.
- Consistent spacing and typography.
- Use icons wherever they improve usability.
- Avoid unnecessary decoration and excessive gradients.
- Follow a 60-30-10 color balance.
- Use semantic theme tokens rather than scattered hardcoded colors.
- Maintain at least 4.5:1 contrast for normal text.

### Theme support

Support:

- Light theme
- Dark theme
- System appearance preference

Use PanelUI's theme system and documented semantic color tokens.

Avoid defining independent color systems inside individual screens.

### Semantic states

Use consistent visual treatment for:

- Success
- Warning
- Error
- Information
- Disabled
- Loading
- Connected
- Disconnected

Use semantic colors and appropriate icons rather than relying on color alone.

### Physical layout convention

The elevated tank is the **top** tank and the ground tank is the **bottom** tank. Mirror the real installation in the UI:

- Always show the elevated tank above the ground tank.
- Apply the same order to cards, sliders, list rows, summaries, and combined readouts.
- Keep each tank's own labels, thresholds, and semantics when reordering.

---

## 5. Application Architecture

Keep the application organized by responsibility.

Suggested structure (adapt to the existing project instead of forcing a complete restructure):

```text
src/
  components/
    common/
    dashboard/
    schedules/
    activity/

  constants/
  hooks/
  services/
    device/
  utils/

app/
  (tabs)/
  _layout.js

```

### Architecture rules

- Screens should primarily handle layout and user interaction.
- Business logic should live outside screen components.
- Device communication should be abstracted behind a service.
- Use reusable components for repeated UI patterns.
- Keep constants and configuration separate from business logic.
- Avoid unnecessary abstraction and excessive file splitting.
- Follow the existing project conventions when they are reasonable.

### Device service abstraction

The UI must not depend directly on whether device data comes from a simulation or a real ESP32.

Use a consistent device service interface.

Initial implementation:

- Mock device service.

Future implementation:

- ESP32 device service.

Switching between these implementations should not require rewriting the dashboard components.

---

## 6. Water Transfer and Safety Rules

The following rules must be respected by all future implementations involving pump control.

1. Stop automatic pumping when the elevated tank reaches 90%.
2. Never start pumping when the elevated tank is already at or above 90%.
3. Never start or continue pumping when the ground tank is in a low-water protection state.
4. Stop the pump when a safety lockout is active.
5. Provide a Stop action whenever pump control is available.
6. Manual operation must not bypass safety conditions.
7. A disconnected device or invalid sensor state must never be treated as a safe condition.
8. Schedule execution must eventually be handled locally by the ESP32, not depend on the mobile app remaining open.

During simulation, these rules must be enforced in the mock device service.

The mobile application must never pretend that a simulated operation is controlling real hardware.

---

## 7. Code Quality and Performance

- Write clean, readable JavaScript.
- Use functional React components and hooks.
- Keep components focused and reusable.
- Avoid duplicated business logic.
- Avoid unnecessary state duplication.
- Avoid unnecessary re-renders.
- Clean up subscriptions and intervals.
- Handle loading, error, empty, and disconnected states.
- Validate user input.
- Use stable callbacks where appropriate.
- Avoid premature optimization.
- Do not introduce dependencies without a clear reason.

---

## 8. Expo and Compatibility

- Preserve the existing Expo SDK version unless an upgrade is explicitly justified.
- Respect Expo-managed dependency versions.
- Use `npx expo install` for Expo-compatible native dependencies.
- Do not manually pin React Native or Metro versions without verifying compatibility.
- Maintain Expo Go compatibility whenever possible.
- Do not modify Metro or Babel configuration without a demonstrated requirement.
- Verify that changes do not break the existing Expo development server.

---

## 9. Development Workflow

Before implementing a feature:

1. Inspect the existing project structure.
2. Read the relevant source files.
3. Check the installed PanelUI components and official documentation.
4. Understand the existing navigation and theme setup.
5. Identify reusable components before creating new ones.
6. Plan the smallest reasonable implementation.

During implementation:

1. Follow these project instructions.
2. Use PanelUI components wherever suitable.
3. Keep changes focused on the requested feature.
4. Preserve existing functionality.
5. Do not rewrite unrelated files.
6. Do not install unnecessary packages.

After implementation:

1. Check for JavaScript errors.
2. Verify imports and component APIs.
3. Run appropriate project checks.
4. Confirm Expo can start.
5. Summarize the files changed and any remaining issues.

---

## 10. Feature Scope

Do not implement features that have not been requested.

The planned application sections are:

- Dashboard
- Schedules
- Activity
- Settings

Implement each section incrementally.

Do not build all screens, hardware integration, or backend infrastructure as part of an unrelated task.

---

## 11. Agent Reporting Requirements

After every implementation task, provide:

- Summary of changes.
- Files created.
- Files modified.
- PanelUI components used.
- Dependencies added or changed, with reasons.
- Verification performed.
- Known limitations or follow-up work.

If PanelUI does not provide a suitable component for a requirement, explicitly report that limitation before introducing an alternative implementation.
