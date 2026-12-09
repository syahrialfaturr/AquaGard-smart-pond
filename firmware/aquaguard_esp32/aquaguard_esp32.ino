/*
 * AquaGuard Smart Pond - ESP32 Edge Firmware
 * Target Board: ESP32 DevKit V1 (30/38 Pin)
 *
 * Libraries required (Arduino Library Manager / PlatformIO):
 * - PubSubClient (Nick O'Leary)
 * - ArduinoJson v6+ (Benoit Blanchon)
 * - OneWire (Paul Stoffregen)
 * - DallasTemperature (Miles Burton)
 * - ESP32Servo (Kevin Harrington)
 * - Adafruit GFX Library & Adafruit SSD1306
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <Preferences.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ESP32Servo.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <time.h>
#include "soc/soc.h"
#include "soc/rtc_cntl_reg.h"

// ============================================================================
// 1. WIFI, MQTT & DEVICE CONFIGURATION
// ============================================================================
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// HiveMQ Cloud / EMQX TLS Broker (Port 8883 for ESP32 TLS)
const char* MQTT_BROKER   = "broker.emqx.io";
const uint16_t MQTT_PORT  = 8883;
const char* MQTT_USER     = "";
const char* MQTT_PASS     = "";

const char* DEVICE_ID     = "AG-ESP32-V1-0042";

// NTP Timezone (WIB = UTC+7)
const long GMT_OFFSET_SEC = 7 * 3600;
const int  DAYLIGHT_SEC   = 0;

// ============================================================================
// 2. HARDWARE PINOUT MAPPING (Matches AGENTS.md Section 3)
// ============================================================================
#define OLED_SDA_PIN      21
#define OLED_SCL_PIN      22
#define OLED_WIDTH        128
#define OLED_HEIGHT       64
#define OLED_ADDR         0x3C

#define DS18B20_PIN       4   // Requires 4.7k Ohm pull-up resistor to 3.3V
#define TDS_ADC_PIN       34  // ADC1
#define TDS_PWR_PIN       26  // Power-gating pin for Anti-Electrolysis
#define TURBIDITY_ADC_PIN 35  // ADC1 (use voltage divider if sensor > 3.3V)

#define ULTRASONIC_TRIG   25  // Dipindah ke D25 (sisi terbuka baris j)
#define ULTRASONIC_ECHO   33  // Dipindah ke D33 (sisi terbuka baris j)

#define SERVO_PIN         13  // Powered directly from 5V 2A adapter (common GND)
#define BUZZER_PIN        27  // Active 5V Buzzer (+)
#define TEST_SERVO_BTN    15  // Tombol fisik/Wokwi untuk simulasi putar servo (aktif LOW)

// Dispenser & Sensor Constants
#define ADC_SAMPLES       15
#define ADC_VREF          3.3f
#define ADC_RESOLUTION    4095.0f

// Ultrasonic tank height calibration (cm)
#define FEED_TANK_EMPTY_CM 24.0f
#define FEED_TANK_FULL_CM  4.0f

// Servo angles & open durations
#define SERVO_CLOSED_DEG  0
#define SERVO_OPEN_DEG    90
#define SERVO_SMALL_MS    800
#define SERVO_MEDIUM_MS   1400
#define SERVO_LARGE_MS    2200

// ============================================================================
// 3. OBJECTS & RUNTIME STATE
// ============================================================================
WiFiClientSecure espClient;
PubSubClient mqttClient(espClient);
Preferences prefs;

OneWire oneWire(DS18B20_PIN);
DallasTemperature tempSensor(&oneWire);
Servo feederServo;
Adafruit_SSD1306 display(OLED_WIDTH, OLED_HEIGHT, &Wire, -1);

// MQTT Topics
String topicTelemetry;
String topicCommand;
String topicConfig;
String topicEvents;

// Edge Config (Persisted in NVS Preferences)
struct EdgeConfig {
  float minTemp        = 24.0f;
  float maxTemp        = 30.0f;
  float maxTds         = 500.0f;
  float maxTurbidity   = 25.0f;
  bool autoHoldFeeding = true;
  String schedules[8];
  uint8_t scheduleCount = 0;
} config;

// Latest Sensor Values
float currentTempC        = 26.5f;
float currentTdsPpm       = 240.0f;
float currentTurbidityNtu = 12.0f;
int   currentFeedStockPct = 80;
String currentWaterStatus = "OPTIMAL";

bool oledAvailable = false;
unsigned long lastTelemetryMs  = 0;
unsigned long lastMqttRetryMs  = 0;
const unsigned long TELEMETRY_INTERVAL_MS = 8000;

bool lowFeedAlertSent     = false;
bool waterDangerAlertSent = false;
String lastFedMinuteKey   = "";
String oledAlertBanner    = "";
unsigned long oledAlertUntilMs = 0;

// ============================================================================
// 4. HELPER FUNCTIONS: FILTERING, CALIBRATION & NVS
// ============================================================================
int readMedianTrimmedAdc(uint8_t pin) {
  int samples[ADC_SAMPLES];
  for (int i = 0; i < ADC_SAMPLES; i++) {
    samples[i] = analogRead(pin);
    delay(10);
  }

  // Insertion sort
  for (int i = 1; i < ADC_SAMPLES; i++) {
    int key = samples[i];
    int j = i - 1;
    while (j >= 0 && samples[j] > key) {
      samples[j + 1] = samples[j];
      j--;
    }
    samples[j + 1] = key;
  }

  // Discard 2 lowest and 2 highest extremes, average middle 11 samples
  long sum = 0;
  int count = 0;
  for (int i = 2; i < ADC_SAMPLES - 2; i++) {
    sum += samples[i];
    count++;
  }
  return (int)(sum / count);
}

float readTemperatureC() {
  tempSensor.requestTemperatures();
  float t = tempSensor.getTempCByIndex(0);
  if (t == DEVICE_DISCONNECTED_C || t < -10.0f || t > 85.0f) {
    Serial.printf("[TEMP] DS18B20 tidak terbaca (raw=%.2f), cek kabel/resistor 4.7k!\n", t);
    return currentTempC; // Retain last valid reading on transient glitch
  }
  return t;
}

float readCompensatedTdsPpm(float tempC) {
  // Anti-Electrolysis Power-Gating: power probe only during reading cycle
  digitalWrite(TDS_PWR_PIN, HIGH);
  delay(150);

  int rawAdc = readMedianTrimmedAdc(TDS_ADC_PIN);

  digitalWrite(TDS_PWR_PIN, LOW);

  float voltage = (rawAdc * ADC_VREF) / ADC_RESOLUTION;
  float compensationCoefficient = 1.0f + 0.02f * (tempC - 25.0f);
  float compensatedVoltage = voltage / compensationCoefficient;

  float tds = (133.42f * powf(compensatedVoltage, 3)
             - 255.86f * powf(compensatedVoltage, 2)
             + 857.39f * compensatedVoltage) * 0.5f;

  return tds < 0.0f ? 0.0f : tds;
}

float readTurbidityNtu() {
  int rawAdc = readMedianTrimmedAdc(TURBIDITY_ADC_PIN);
  float voltage = (rawAdc * ADC_VREF) / ADC_RESOLUTION;

  // Map 3.3V (clear) -> ~0 NTU, lower voltage (turbid) -> higher NTU
  if (voltage >= 3.15f) return 1.0f;
  float ntu = (3.15f - voltage) * 45.0f;
  return ntu < 0.0f ? 0.0f : ntu;
}

int readFeedStockPct() {
  digitalWrite(ULTRASONIC_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(ULTRASONIC_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(ULTRASONIC_TRIG, LOW);

  long duration = pulseIn(ULTRASONIC_ECHO, HIGH, 30000);
  if (duration == 0) {
    Serial.println("[HCSR04] Timeout (duration=0), cek VCC 5V, GND, Trig(D25), Echo(D33)!");
    return currentFeedStockPct;
  }

  float distanceCm = (duration * 0.0343f) / 2.0f;
  float pct = ((FEED_TANK_EMPTY_CM - distanceCm) /
               (FEED_TANK_EMPTY_CM - FEED_TANK_FULL_CM)) * 100.0f;

  if (pct < 0.0f) pct = 0.0f;
  if (pct > 100.0f) pct = 100.0f;
  int result = (int)roundf(pct);
  Serial.printf("[HCSR04] Jarak: %.1f cm -> %d%%\n", distanceCm, result);
  return result;
}

String classifyWaterStatus(float tempC, float tdsPpm, float turbNtu) {
  if (tempC < config.minTemp || tempC > config.maxTemp ||
      tdsPpm > config.maxTds || turbNtu > config.maxTurbidity) {
    return "DANGER";
  }

  if (tempC <= config.minTemp + 0.8f || tempC >= config.maxTemp - 0.8f ||
      tdsPpm >= config.maxTds * 0.85f || turbNtu >= config.maxTurbidity * 0.85f) {
    return "WARNING";
  }

  return "OPTIMAL";
}

void saveConfigToNvs() {
  prefs.begin("aquaguard", false);
  prefs.putFloat("minTemp", config.minTemp);
  prefs.putFloat("maxTemp", config.maxTemp);
  prefs.putFloat("maxTds", config.maxTds);
  prefs.putFloat("maxTurb", config.maxTurbidity);
  prefs.putBool("autoHold", config.autoHoldFeeding);
  prefs.putUChar("schedCnt", config.scheduleCount);
  for (uint8_t i = 0; i < config.scheduleCount && i < 8; i++) {
    String key = "sched_" + String(i);
    prefs.putString(key.c_str(), config.schedules[i]);
  }
  prefs.end();
}

void loadConfigFromNvs() {
  prefs.begin("aquaguard", true);
  config.minTemp = prefs.getFloat("minTemp", 24.0f);
  config.maxTemp = prefs.getFloat("maxTemp", 30.0f);
  config.maxTds = prefs.getFloat("maxTds", 500.0f);
  config.maxTurbidity = prefs.getFloat("maxTurb", 25.0f);
  config.autoHoldFeeding = prefs.getBool("autoHold", true);
  config.scheduleCount = prefs.getUChar("schedCnt", 2);

  if (config.scheduleCount == 0 && !prefs.isKey("schedCnt")) {
    config.scheduleCount = 2;
    config.schedules[0] = "07:00";
    config.schedules[1] = "17:00";
  } else {
    for (uint8_t i = 0; i < config.scheduleCount && i < 8; i++) {
      String key = "sched_" + String(i);
      config.schedules[i] = prefs.getString(key.c_str(), "");
    }
  }
  prefs.end();
}

// ============================================================================
// 5. ACTUATORS: BUZZER, OLED & SERVO FEEDER WITH SAFETY INTERLOCK
// ============================================================================
void buzzWarning(uint8_t beeps, uint16_t onMs) {
  for (uint8_t i = 0; i < beeps; i++) {
    digitalWrite(BUZZER_PIN, HIGH);
    delay(onMs);
    digitalWrite(BUZZER_PIN, LOW);
    if (i < beeps - 1) delay(120);
  }
}

void updateOledDisplay() {
  if (!oledAvailable) return;
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);

  if (oledAlertBanner.length() > 0 && millis() < oledAlertUntilMs) {
    display.fillRect(0, 0, 128, 16, SSD1306_WHITE);
    display.setTextColor(SSD1306_BLACK);
    display.setTextSize(1);
    display.setCursor(4, 4);
    display.print("PERINGATAN INTERLOCK");
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 24);
    display.setTextSize(1);
    display.println(oledAlertBanner);
    display.setCursor(0, 48);
    display.printf("Air: %s", currentWaterStatus.c_str());
    display.display();
    return;
  }

  display.setTextSize(1);
  display.setCursor(0, 0);
  display.printf("AquaGuard [%s]", currentWaterStatus.c_str());
  display.drawLine(0, 10, 128, 10, SSD1306_WHITE);

  display.setCursor(0, 16);
  display.printf("Suhu : %.1f C", currentTempC);
  display.setCursor(0, 28);
  display.printf("TDS  : %.0f ppm", currentTdsPpm);
  display.setCursor(0, 40);
  display.printf("Keruh: %.1f NTU", currentTurbidityNtu);
  display.setCursor(0, 52);
  display.printf("Pakan: %d%% | %s",
                 currentFeedStockPct,
                 mqttClient.connected() ? "MQTT OK" : "OFFLINE");
  display.display();
}

unsigned long getEpochTimestamp() {
  time_t now;
  time(&now);
  return (now > 1700000000) ? (unsigned long)now : (millis() / 1000);
}

void publishEventJson(const char* eventName,
                      const char* portion,
                      int grams,
                      const char* message) {
  if (!mqttClient.connected()) return;

  StaticJsonDocument<256> doc;
  doc["event"] = eventName;
  if (portion && strlen(portion) > 0) doc["portion"] = portion;
  if (grams >= 0) doc["grams"] = grams;
  doc["message"] = message;
  doc["timestamp"] = getEpochTimestamp();

  char buffer[256];
  serializeJson(doc, buffer);
  mqttClient.publish(topicEvents.c_str(), buffer);
}

void executeFeedingWithInterlock(const String& portionStr, bool isScheduled) {
  // Refresh water readings right before servo actuation
  currentTempC = readTemperatureC();
  currentTdsPpm = readCompensatedTdsPpm(currentTempC);
  currentTurbidityNtu = readTurbidityNtu();
  currentWaterStatus = classifyWaterStatus(currentTempC, currentTdsPpm, currentTurbidityNtu);

  // Edge Computing Safety Interlock
  if (config.autoHoldFeeding && currentWaterStatus == "DANGER") {
    buzzWarning(3, 250);
    oledAlertBanner = "Pakan ditunda!\nStatus air DANGER.";
    oledAlertUntilMs = millis() + 8000;
    updateOledDisplay();

    publishEventJson(
      "FEEDING_DELAYED_BAD_WATER",
      portionStr.c_str(),
      0,
      "Pakan ditunda otomatis oleh ESP32 karena kualitas air berstatus DANGER."
    );
    return;
  }

  int openDurationMs = SERVO_MEDIUM_MS;
  int gramsEstimate = 60;
  if (portionStr == "SMALL") {
    openDurationMs = SERVO_SMALL_MS;
    gramsEstimate = 35;
  } else if (portionStr == "LARGE") {
    openDurationMs = SERVO_LARGE_MS;
    gramsEstimate = 95;
  }

  // Actuate Servo MG996R
  feederServo.write(SERVO_OPEN_DEG);
  delay(openDurationMs);
  feederServo.write(SERVO_CLOSED_DEG);

  // Re-measure feed stock percentage after dispensing
  currentFeedStockPct = readFeedStockPct();
  updateOledDisplay();

  const char* msg = isScheduled
    ? "Jadwal pakan otomatis berhasil dieksekusi oleh ESP32."
    : "Perintah tebar pakan manual berhasil dieksekusi oleh ESP32.";

  publishEventJson("FEEDING_SUCCESS", portionStr.c_str(), gramsEstimate, msg);
}

// ============================================================================
// 6. MQTT CALLBACK & TELEMETRY PUBLISH
// ============================================================================
void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  String topicStr(topic);
  StaticJsonDocument<512> doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) {
    Serial.printf("[MQTT] JSON parse error: %s\n", err.c_str());
    return;
  }

  if (topicStr == topicCommand) {
    const char* action = doc["action"] | "";
    String portion = String(doc["portion"] | "MEDIUM");
    portion.toUpperCase();

    if (strcmp(action, "FEED_NOW") == 0) {
      Serial.printf("[CMD] FEED_NOW portion=%s\n", portion.c_str());
      executeFeedingWithInterlock(portion, false);
    } else if (strcmp(action, "TEST_SERVO") == 0) {
      Serial.println("[CMD] TEST_SERVO (simulasi putar servo bypass interlock)!");
      feederServo.write(SERVO_OPEN_DEG);
      delay(1000);
      feederServo.write(SERVO_CLOSED_DEG);
    }
  } else if (topicStr == topicConfig) {
    if (doc.containsKey("min_temp")) config.minTemp = doc["min_temp"].as<float>();
    if (doc.containsKey("max_temp")) config.maxTemp = doc["max_temp"].as<float>();
    if (doc.containsKey("max_tds")) config.maxTds = doc["max_tds"].as<float>();
    if (doc.containsKey("max_turbidity")) config.maxTurbidity = doc["max_turbidity"].as<float>();
    if (doc.containsKey("auto_hold_feeding")) {
      config.autoHoldFeeding = doc["auto_hold_feeding"].as<bool>();
    }

    if (doc.containsKey("feeding_schedules") && doc["feeding_schedules"].is<JsonArray>()) {
      JsonArray arr = doc["feeding_schedules"].as<JsonArray>();
      config.scheduleCount = 0;
      for (JsonVariant v : arr) {
        if (config.scheduleCount >= 8) break;
        String t = v.as<String>();
        if (t.length() >= 4) {
          config.schedules[config.scheduleCount++] = t;
        }
      }
    }

    saveConfigToNvs();
    Serial.println("[CFG] Updated & saved to NVS Preferences.");
  }
}

void publishTelemetry() {
  StaticJsonDocument<256> doc;
  doc["temp_c"] = roundf(currentTempC * 10.0f) / 10.0f;
  doc["tds_ppm"] = roundf(currentTdsPpm);
  doc["turbidity_ntu"] = roundf(currentTurbidityNtu * 10.0f) / 10.0f;
  doc["feed_stock_pct"] = currentFeedStockPct;
  doc["water_status"] = currentWaterStatus;
  doc["timestamp"] = getEpochTimestamp();

  char buffer[256];
  serializeJson(doc, buffer);
  mqttClient.publish(topicTelemetry.c_str(), buffer);
}

void ensureMqttConnected() {
  if (mqttClient.connected()) return;
  if (WiFi.status() != WL_CONNECTED) return;
  if (millis() - lastMqttRetryMs < 5000) return;
  lastMqttRetryMs = millis();

  String clientId = String("aquaguard-esp32-") + DEVICE_ID;
  bool connected = (strlen(MQTT_USER) > 0)
    ? mqttClient.connect(clientId.c_str(), MQTT_USER, MQTT_PASS)
    : mqttClient.connect(clientId.c_str());

  if (connected) {
    Serial.println("[MQTT] Connected to broker.");
    mqttClient.subscribe(topicCommand.c_str(), 1);
    mqttClient.subscribe(topicConfig.c_str(), 1);
  } else {
    Serial.printf("[MQTT] Connect failed, rc=%d\n", mqttClient.state());
  }
}

void checkLocalSchedules() {
  struct tm timeinfo;
  if (!getLocalTime(&timeinfo, 10)) return;

  char hhmm[6];
  snprintf(hhmm, sizeof(hhmm), "%02d:%02d", timeinfo.tm_hour, timeinfo.tm_min);
  String nowKey(hhmm);

  if (nowKey == lastFedMinuteKey) return;

  for (uint8_t i = 0; i < config.scheduleCount; i++) {
    if (config.schedules[i] == nowKey) {
      lastFedMinuteKey = nowKey;
      Serial.printf("[SCHED] Triggering schedule at %s\n", hhmm);
      executeFeedingWithInterlock("MEDIUM", true);
      break;
    }
  }
}

// ============================================================================
// 7. SETUP & MAIN LOOP
// ============================================================================
void setup() {
  WRITE_PERI_REG(RTC_CNTL_BROWN_OUT_REG, 0); // Cegah false brownout reset saat lonjakan RF Wi-Fi di kabel USB
  Serial.begin(115200);
  delay(500);
  Serial.println("\n[BOOT] AquaGuard ESP32 starting...");

  pinMode(TDS_PWR_PIN, OUTPUT);
  digitalWrite(TDS_PWR_PIN, LOW);

  pinMode(ULTRASONIC_TRIG, OUTPUT);
  pinMode(ULTRASONIC_ECHO, INPUT);

  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);

  pinMode(TEST_SERVO_BTN, INPUT_PULLUP);

  // Build MQTT topics matching React Native app
  String prefix = String("aquaguard/") + DEVICE_ID;
  topicTelemetry = prefix + "/telemetry";
  topicCommand   = prefix + "/command";
  topicConfig    = prefix + "/config";
  topicEvents    = prefix + "/events";

  Serial.println("[BOOT] Loading NVS config...");
  loadConfigFromNvs();

  // Initialize OLED I2C only if device responds at OLED_ADDR
  Wire.begin(OLED_SDA_PIN, OLED_SCL_PIN);
  Wire.beginTransmission(OLED_ADDR);
  if (Wire.endTransmission() == 0 && display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    oledAvailable = true;
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 20);
    display.println("AquaGuard Smart Pond");
    display.println("Menghubungkan WiFi...");
    display.display();
  } else {
    Serial.println("[BOOT] OLED tidak terdeteksi, dilewati.");
  }

  // Initialize DS18B20 & Servo
  Serial.println("[BOOT] Init DS18B20 & Servo...");
  tempSensor.begin();
  Serial.printf("[TEMP] Jumlah sensor DS18B20 terdeteksi: %d\n", tempSensor.getDeviceCount());
  feederServo.attach(SERVO_PIN);
  feederServo.write(SERVO_CLOSED_DEG);

  // Connect Wi-Fi & NTP
  Serial.printf("[WIFI] Connecting to %s...\n", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  unsigned long wifiStart = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - wifiStart < 15000) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[WIFI] Connected! IP: ");
    Serial.println(WiFi.localIP());
    configTime(GMT_OFFSET_SEC, DAYLIGHT_SEC, "pool.ntp.org", "time.nist.gov");
  } else {
    Serial.printf("[WIFI] Gagal konek (status=%d). Pastikan Wi-Fi 2.4GHz & password benar.\n", WiFi.status());
  }

  // Configure TLS MQTT (setInsecure for quick setup; replace with Root CA in production)
  espClient.setInsecure();
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setBufferSize(512);
  mqttClient.setCallback(onMqttMessage);
  Serial.println("[BOOT] Setup selesai.");
}

void loop() {
  // Cek tombol simulasi servo fisik/Wokwi (GPIO 15 ditekan ke GND)
  if (digitalRead(TEST_SERVO_BTN) == LOW) {
    delay(50);
    if (digitalRead(TEST_SERVO_BTN) == LOW) {
      Serial.println("[BTN] Tombol simulasi servo ditekan!");
      feederServo.write(SERVO_OPEN_DEG);
      delay(1000);
      feederServo.write(SERVO_CLOSED_DEG);
      while (digitalRead(TEST_SERVO_BTN) == LOW) {
        delay(20);
      }
    }
  }

  if (WiFi.status() == WL_CONNECTED) {
    ensureMqttConnected();
    mqttClient.loop();
  }

  checkLocalSchedules();

  if (millis() - lastTelemetryMs >= TELEMETRY_INTERVAL_MS) {
    lastTelemetryMs = millis();

    currentTempC = readTemperatureC();
    currentTdsPpm = readCompensatedTdsPpm(currentTempC);
    currentTurbidityNtu = readTurbidityNtu();
    currentFeedStockPct = readFeedStockPct();
    currentWaterStatus = classifyWaterStatus(currentTempC, currentTdsPpm, currentTurbidityNtu);

    // Local & MQTT alerts on critical conditions
    if (currentWaterStatus == "DANGER") {
      buzzWarning(2, 150);
      if (!waterDangerAlertSent) {
        waterDangerAlertSent = true;
        publishEventJson("WATER_DANGER_ALERT", "", -1, "Kualitas air berstatus DANGER!");
      }
    } else {
      waterDangerAlertSent = false;
    }

    if (currentFeedStockPct < 15) {
      if (!lowFeedAlertSent) {
        lowFeedAlertSent = true;
        buzzWarning(1, 200);
        publishEventJson("LOW_FEED_ALERT", "", -1, "Stok pakan di tabung < 15%.");
      }
    } else if (currentFeedStockPct >= 20) {
      lowFeedAlertSent = false;
    }

    publishTelemetry();
    updateOledDisplay();
  }
}
