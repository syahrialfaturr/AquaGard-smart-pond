# AquaGuard ESP32 Firmware

Firmware untuk mikrokontroler **ESP32 DevKit V1** pada [`aquaguard_esp32.ino`](aquaguard_esp32.ino) yang terhubung dengan aplikasi mobile AquaGuard Smart Pond melalui MQTT.

## Library yang Dibutuhkan

Instal melalui **Arduino Library Manager** atau **PlatformIO**:
* `PubSubClient` (Nick O'Leary)
* `ArduinoJson` (v6+)
* `OneWire` & `DallasTemperature`
* `ESP32Servo`
* `Adafruit GFX Library` & `Adafruit SSD1306`

## Pemetaan Pinout ESP32

| Komponen | Pin ESP32 | Catatan Teknis |
| :--- | :--- | :--- |
| **OLED 0.96" I2C** | `GPIO 21` (SDA), `GPIO 22` (SCL) | VCC ke `3.3V` |
| **DS18B20 Waterproof** | `GPIO 4` | Wajib resistor pull-up `4.7kΩ` ke `3.3V` |
| **TDS Meter V1.0** | `GPIO 34` (AOUT), `GPIO 26` (PWR) | ADC1 + *power-gating* anti-elektrolisis |
| **Turbidity Sensor** | `GPIO 35` (AOUT) | Gunakan pembagi tegangan jika output > `3.3V` |
| **Ultrasonic HC-SR04** | `GPIO 5` (TRIG), `GPIO 18` (ECHO) | Mengukur sisa tinggi stok pakan (%) |
| **Servo MG996R** | `GPIO 13` (PWM) | VCC langsung ke Adaptor 5V 2A (*common ground*) |
| **Buzzer Aktif 5V** | `GPIO 27` (+) | Negatif (-) ke `GND` |

## Cara Konfigurasi & Upload

1. Buka [`aquaguard_esp32.ino`](aquaguard_esp32.ino) di Arduino IDE atau PlatformIO.
2. Sesuaikan konfigurasi di bagian atas file:
   * `WIFI_SSID` & `WIFI_PASSWORD`
   * `MQTT_BROKER`, `MQTT_PORT` (`8883` untuk TLS), `MQTT_USER`, `MQTT_PASS`
   * `DEVICE_ID` (samakan dengan `EXPO_PUBLIC_DEVICE_ID` di `.env` aplikasi mobile, default: `AG-ESP32-V1-0042`)
   * `FEED_TANK_EMPTY_CM` & `FEED_TANK_FULL_CM` sesuai tinggi tabung dispenser pakan.
3. Pilih board **ESP32 Dev Module** dan upload ke ESP32 DevKit V1.

## Topik MQTT

* **Publish:** `aquaguard/{DEVICE_ID}/telemetry` (setiap 8 detik) & `aquaguard/{DEVICE_ID}/events`
* **Subscribe:** `aquaguard/{DEVICE_ID}/command` & `aquaguard/{DEVICE_ID}/config` (retained)
