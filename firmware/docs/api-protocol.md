# Proposed local API protocol

The endpoints in this document are proposals only; none are implemented by the
firmware startup skeleton.

## Local-network architecture

During setup, the ESP32 is intended to provide a local access point for Wi-Fi
provisioning. After credentials are configured, it is intended to join the
user's local Wi-Fi network in station mode. The Expo application will then
communicate directly with the ESP32 over that local network. No cloud service
is part of this design.

The device address and provisioning flow are not finalized. Do not include
real Wi-Fi credentials in source code, logs, or committed configuration.

## Proposed endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/device` | Device information |
| GET | `/api/health` | Device health |
| GET | `/api/wifi/status` | Wi-Fi provisioning status |
| POST | `/api/wifi/config` | Configure router credentials |
| GET | `/api/events` | SSE telemetry |
| GET | `/api/activity` | Activity history |

## JSON conventions

JSON endpoints should use `Content-Type: application/json`. A proposed
successful response shape is:

```json
{
  "ok": true,
  "data": {}
}
```

A proposed error response shape is:

```json
{
  "ok": false,
  "error": {
    "code": "invalid_request",
    "message": "The request could not be processed."
  }
}
```

Exact fields and error codes remain to be defined alongside endpoint
implementation. Responses should not expose stored Wi-Fi credentials.

## Proposed SSE event format

`GET /api/events` is intended to return `text/event-stream` with named events.
Each event's `data` field should contain a compact JSON envelope with a
monotonically increasing event ID, event type, Unix timestamp in seconds, and
type-specific data. For example:

```text
id: 123
event: tank_update
data: {"id":123,"type":"tank_update","ts":1796112000,"data":{"ground":40,"elevated":65}}
```

Telemetry should be emitted when meaningful values change; heartbeat events
may be used for connection monitoring. The exact event payloads and reconnect
behavior remain to be finalized before implementation.
