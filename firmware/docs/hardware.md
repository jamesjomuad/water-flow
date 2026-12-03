# WaterFlow hardware baseline

| Item | Current baseline |
| --- | --- |
| ESP32 model | To be confirmed |
| Pump | 24V DC, 120W, 5A |
| Ground tank | 1,000 liters |
| Elevated tank | 1,000 liters |
| Tank sensors | Float switches only |
| Elevated tank stop target | 90% |
| Ground tank low-water protection | Required; threshold configurable |
| Pump output | Disabled until hardware safety validation |

No sensor pin assignments or pump driver circuit are confirmed. Do not enable
physical pump output until the driver circuit, relay or MOSFET, wiring, and
safety arrangement have been reviewed and validated.
