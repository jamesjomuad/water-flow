# WaterFlow ESP32 provisioning API

This is the proposed local firmware contract used by the app's onboarding flow. It is not proof of working firmware or hardware integration. The app verifies every response and does not complete setup when a request is merely sent.

## Setup network

- SSID: `WaterFlow-Setup`
- Setup address: `http://192.168.4.1`
- The setup network password is provided with the controller firmware or hardware. The app does not assume or display a default password.
- On Android, the user connects manually through Wi-Fi settings. Expo Go cannot switch networks or confirm the active SSID. The app verifies access by requesting the status endpoint.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/wifi/status` | Report setup, router connection, or provisioning error |
| `POST` | `/api/wifi/config` | Accept household Wi-Fi credentials |
| `GET` | `/api/device` | Return controller identity and API version |
| `GET` | `/api/health` | Verify controller availability |
| `GET` | `/api/events` | Reserved for future device telemetry |

### `GET /api/wifi/status`

Return one of these states:

```json
{ "state": "setup" }
```

```json
{ "state": "connecting" }
```

```json
{ "state": "connected" }
```

```json
{ "state": "error", "errorCode": "invalid_credentials" }
```

Supported `errorCode` values include `invalid_credentials`, `ssid_not_found`, `timeout`, and `failed`. The response must not include the submitted password.

### `POST /api/wifi/config`

Request:

```json
{ "ssid": "HomeWiFi", "password": "..." }
```

The password is only held in the onboarding screen and the in-flight request. It is not written to AsyncStorage, Zustand persistence, activity history, or application logs.

Return `accepted: true` only after the firmware has accepted the request for processing:

```json
{ "accepted": true }
```

This response is not a successful-connection signal. The app waits for `state: "connected"` or a verified controller discovery.

### `GET /api/device`

```json
{
  "type": "waterflow_device",
  "deviceId": "waterflow-001",
  "name": "WaterFlow Controller",
  "ip": "192.168.1.100",
  "apiVersion": 1,
  "firmwareVersion": "1.0.0"
}
```

The app requires a non-empty ID, name, firmware version, a valid IPv4 address, and API version `1`. It then verifies `/api/health` at the reported address.

### `GET /api/health`

```json
{ "online": true, "apiVersion": 1 }
```

The response may use `status: "ok"` instead of `online: true`. If an API version is present, it must be `1`.

## Discovery and platform limitations

Discovery attempts UDP first, then `waterflow.local`, then a previously saved IP address. UDP discovery is intentionally marked unsupported in Expo Go; mDNS is attempted but is not guaranteed. There is no subnet scan and no manually entered or fabricated IP fallback. If no supported method finds and verifies a device, onboarding remains incomplete and reports the limitation.

The phone and ESP32 must be reachable on the same local network after provisioning. The app cannot guarantee Android will leave the setup network or automatically join the household Wi-Fi.

For UI tests, `OnboardingScreen` accepts an injected setup service; `createMockDeviceSetupService()` supplies a clearly labeled preview result. Preview details are not persisted and are never presented as a verified hardware connection.

## Security requirements before production

The proposed provisioning endpoint uses local, unauthenticated HTTP. The app warns about this limitation and only sends credentials after the user deliberately connects to the controller setup network. A secured setup AP can protect the local radio link, but HTTP does not provide end-to-end encryption or authenticate the controller.

Before production firmware is deployed, define a per-device pairing secret and an authenticated provisioning exchange (or another reviewed transport-security design). Do not use an open setup network or treat the current HTTP contract as production-secure. The firmware must never echo or log the Wi-Fi password.

The app stores only the verified device ID, name, last known IP, API version, and firmware version. Its base URL is derived from the verified IP. The Dashboard's telemetry transport remains simulated until a real ESP32 event transport is implemented and selected.

Expo Go uses the native host app's Android networking policy for cleartext HTTP. That behavior is not guaranteed across Expo Go builds; no global cleartext permission is enabled by this project. A future standalone build must use a reviewed local-network security configuration or a secure firmware transport.
