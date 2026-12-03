# WaterFlow ESP32 Firmware

This project is the independent Arduino firmware for the WaterFlow ESP32
controller. It is separate from the Expo application at the repository root.
The current source is only a safe startup skeleton; it does not connect to
Wi-Fi, read sensors, serve an API, or activate pump hardware.

## Requirements

- PlatformIO Core CLI or the PlatformIO IDE extension
- A supported ESP32 development board (the exact model is still to be confirmed)

## Build, upload, and monitor

Run these commands from `firmware/waterflow-esp32`:

```sh
pio run
pio run --target upload
pio device monitor
```

The configured serial monitor speed is `115200`. Uploading requires a
connected board and is intentionally not part of the repository setup task.

## Board selection

The `esp32-placeholder` environment currently uses PlatformIO's generic
`esp32dev` board definition as a placeholder only. Once the physical board is
confirmed, replace the `board` value in `platformio.ini` with that model's
PlatformIO board ID. Do not select an ESP32-S3 or ESP32-C3 unless that is the
confirmed hardware.

## Source layout

- `src/wifi/`: provisioning and station connectivity
- `src/api/`: HTTP and future SSE endpoints
- `src/sensors/`: float-switch inputs and validation
- `src/pump/`: pump command abstraction and safety interlocks
- `src/storage/`: LittleFS configuration and activity history
- `src/system/`: startup and runtime coordination
- `include/`: shared project headers
- `lib/`: project-local libraries
- `test/`: PlatformIO tests
