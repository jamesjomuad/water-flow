# WaterFlow

WaterFlow is an Android-first application and ESP32 firmware project for
monitoring and controlling a water transfer system. The system is designed to
move water from a ground-level tank to an elevated tank, with the mobile app
communicating with a local ESP32 controller over Wi-Fi.

Development is currently split between a working mobile simulation and an
initial firmware project skeleton. **Physical ESP32, sensor, and pump
integration is not complete.**

## Objectives

- Show ground and elevated tank levels, sensor state, system health, and
  meaningful activity.
- Support manual pump commands while enforcing high-level and low-water safety
  protections.
- Allow users to access the Dashboard without a controller and clearly
  distinguish simulation from a verified physical connection.
- Keep device communication behind services so the UI can move from simulated
  events to a local ESP32 API.
- Eventually run device safety and scheduled behavior locally on the ESP32.
  Automatic schedules are not currently implemented.

## System architecture

### Mobile application — implemented simulation

The app uses Expo Router for navigation and Zustand for UI state. In simulation
mode, the device simulator generates state changes and events, the simulated
SSE-compatible transport delivers them, and the device event service validates
the event envelopes before updating the relevant Zustand stores or activity
service. Dashboard and Activity screens display that state.

Manual pump commands use a separate device command service. In the current
simulation, commands update mock device state and publish events; the UI
reflects those events rather than treating a command as real hardware control.
The simulator enforces the elevated-tank stop target and ground-tank
low-water protection. It does not automatically start the pump.

Device setup is also separated behind services. The onboarding UI can submit
credentials to the proposed local API and verify a discovered controller, but
the firmware endpoints are not implemented yet. Skipping setup completes
onboarding without claiming that an ESP32 is connected. The Dashboard remains
available with simulation clearly labeled.

### ESP32 firmware — planned beyond startup skeleton

The firmware project is separate from the Expo build. Its planned modules are
Wi-Fi provisioning and station connectivity, HTTP/SSE API, float-switch
handling, safety-guarded pump control, LittleFS storage, and system
coordination. At present, firmware contains only a serial startup skeleton and
module placeholders. It does not connect to Wi-Fi, read sensors, serve an API,
or operate pump hardware.

## Hardware baseline

| Component | Specification |
| --- | --- |
| ESP32 | Model to be confirmed |
| Pump | 24V DC, 120W, 5A |
| Ground tank | 1,000 liters |
| Elevated tank | 1,000 liters |
| Level sensors | Float switches only |
| Elevated tank stop target | 90% |
| Ground tank low-water protection | Required; threshold configurable |
| Physical pump output | Disabled pending hardware safety validation |

No sensor pin assignments or pump driver circuit are confirmed. Do not enable
pump output until the relay/MOSFET driver, wiring, and safety arrangement have
been reviewed and validated. See [the hardware baseline](firmware/docs/hardware.md).

## Technology stacks

### Mobile

- Expo SDK `~58.1.0` and React Native `0.88.1`
- JavaScript (ES modules), Expo Router, and npm
- Zustand `^5.1.0` for application state
- PanelUI (`panelui-native`) `1.5.0` for the UI component system
- AsyncStorage for local simulated activity and app configuration

### Firmware

- C++ with the Arduino framework
- PlatformIO `espressif32` platform
- LittleFS as the configured firmware filesystem
- Serial monitor speed: `115200`
- PlatformIO board ID `esp32dev` is a **placeholder**, not a confirmed hardware
  selection. Update it after confirming the physical board; do not assume an
  ESP32-S3 or ESP32-C3.

## Repository structure

```text
.
├── app/                         # Expo Router screens and navigation
├── assets/                      # Mobile app assets
├── docs/                        # Proposed device provisioning contract
├── firmware/
│   ├── docs/                    # Hardware baseline and proposed API protocol
│   └── waterflow-esp32/
│       ├── include/
│       ├── lib/
│       ├── src/
│       │   ├── api/
│       │   ├── pump/
│       │   ├── sensors/
│       │   ├── storage/
│       │   ├── system/
│       │   └── wifi/
│       ├── test/
│       ├── platformio.ini
│       └── README.md
├── src/
│   ├── components/              # Dashboard, Activity, Settings, common UI
│   ├── constants/
│   ├── hooks/
│   ├── services/                # Device, activity, setup, and storage logic
│   ├── stores/                  # Zustand stores
│   └── utils/
├── AGENTS.md                    # Project-specific development constraints
├── app.json
├── package.json
└── README.md
```

## Run the Expo application

Install the JavaScript dependencies from the repository root:

```powershell
npm install
```

Start Expo or launch the Android target:

```powershell
npm start
npm run android
```

Other configured scripts are `npm run ios` and `npm run web`. The app currently
uses simulated device data; connecting the phone to Wi-Fi does not connect it
to a physical controller.

## Build and upload firmware

Install PlatformIO Core or use the PlatformIO IDE extension. From PowerShell,
run the following from the repository root:

```powershell
Set-Location firmware\waterflow-esp32
pio run
pio run --target upload
pio device monitor
```

The serial monitor is configured for `115200` baud. Upload only after the
physical board model is confirmed and connected. To change the board, update
the `board` value for `esp32-placeholder` in
[`platformio.ini`](firmware/waterflow-esp32/platformio.ini) to the confirmed
model's PlatformIO board ID. The firmware build has not yet been verified in
this environment because PlatformIO CLI is unavailable.

## Local Wi-Fi provisioning

The app includes an onboarding flow for device setup. For the proposed
firmware workflow:

1. Connect the phone manually to the controller's setup access point. The
   proposed SSID and setup address are `WaterFlow-Setup` and
   `http://192.168.4.1`; use the pairing password supplied with the controller.
2. Verify the setup connection, then enter the household Wi-Fi credentials in
   the app. The app holds the password in screen memory and for the in-flight
   request; it does not persist it.
3. The app sends `POST /api/wifi/config`, waits for the controller to join the
   local network, then discovers and verifies the device using its information
   and health endpoints.
4. After verification, the app stores device identity and connection details.
   Saved details alone do not mean the device is currently connected.

These are **proposed firmware endpoints**, not a working hardware workflow:
the current firmware does not create the setup access point or implement the
provisioning API. Expo Go also cannot reliably switch Wi-Fi networks or
guarantee local cleartext HTTP behavior. The proposed unauthenticated HTTP
provisioning flow is not production-secure; a reviewed pairing and transport
security design is required before deployment. See the [provisioning API
contract](docs/device-provisioning-api.md).

## HTTP API and SSE

The intended communication is local-network HTTP between the app and ESP32;
there is no cloud service in the design. The proposed API is documented in
[the firmware protocol](firmware/docs/api-protocol.md):

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/device` | Device information |
| GET | `/api/health` | Device health |
| GET | `/api/wifi/status` | Wi-Fi provisioning status |
| POST | `/api/wifi/config` | Configure router credentials |
| GET | `/api/events` | SSE telemetry |
| GET | `/api/activity` | Activity history |

The mobile app currently selects an **in-process simulated SSE-compatible
transport**. It uses event envelopes with `id`, `type`, `ts`, and `data`, and
supports `device_status`, `tank_update`, `sensor_update`, `pump_update`,
`activity`, and `heartbeat` events. The `/api/events` path is reserved for a
future real ESP32 SSE transport; no real SSE client or firmware endpoint is
currently active.

## Activity logging and retention

In the mobile simulation, meaningful events are stored locally as
newline-delimited JSON through AsyncStorage. The mock activity store retains up
to 500 records; the Activity screen can filter records to the last seven days,
but that filter is not a seven-day storage-retention policy.

The firmware plan is to write meaningful events to a compact JSON Lines log on
LittleFS and apply rolling seven-day retention. That firmware storage and
retention behavior is **planned, not implemented**. Sensor polling cycles
should not create activity records.

## Development status

### Implemented

- Expo Dashboard, Activity, Settings, onboarding, and a simulated device
  service.
- Mock SSE event generation, validation, store updates, reconnection behavior,
  and lifecycle cleanup.
- Manual commands against the simulated device with simulation safety
  protections; these do not operate physical hardware.
- Onboarding skip and disconnected-device presentation, separate from
  provisioning completion.
- An app-side setup client and proposed API contracts; successful physical
  setup requires compatible firmware that does not exist yet.
- PlatformIO Arduino project structure, placeholder board environment, and
  serial startup skeleton.

### Planned

- Confirm the ESP32 model and replace the placeholder PlatformIO board ID.
- Implement and test access-point provisioning, station-mode Wi-Fi, and the
  documented HTTP endpoints.
- Implement the real SSE stream and switchable ESP32 transport.
- Implement float-switch input validation and fault handling.
- Implement LittleFS configuration persistence and seven-day activity
  retention.
- Complete hardware review and verify fail-safe pump control before enabling
  any physical output.
- Perform on-device Expo Go/local-network and firmware integration tests.

No physical ESP32 connection, sensor readings, or pump control is currently
available. Automatic schedules and cloud services are not part of the current
implementation.
