# Project Context: AquaGuard Smart Pond (IoT & React Native Mobile App)

## 1. Project Overview & Core Value Proposition

**AquaGuard Smart Pond** adalah sistem terintegrasi berbasis Internet of Things (IoT) dan **aplikasi mobile Android/iOS (React Native / Expo)** untuk memantau kualitas air kolam ikan secara *real-time* sekaligus mengotomatiskan pemberian pakan berdasarkan kondisi kesehatan air (*Smart Feeding Interlock*).

* **Latar Belakang Masalah:** Dalam budidaya ikan skala rumahan/kolam hias, kualitas air yang memburuk (suhu ekstrem, lonjakan amonia/TDS, kekeruhan tinggi) menurunkan nafsu makan ikan. Jika pakan tetap diberikan saat air buruk, pelet mengendap, membusuk, dan meracuni seluruh ikan (*overfeeding*).

* **Solusi Utama (Competitive Advantage):**

  1. **Smart Safety Interlock (Edge Logic):** Sebelum mengeksekusi jadwal pakan, ESP32 mengevaluasi data sensor air. Jika status air berstatus `DANGER` (merah), pemberian pakan otomatis ditunda, buzzer berbunyi, dan *push notification* darurat dikirim ke aplikasi mobile.

  2. **Temperature-Compensated TDS & Anti-Electrolysis:** Pembacaan TDS dikalibrasi otomatis dengan suhu air (DS18B20) dan menerapkan *power-gating* (sensor hanya dialiri listrik saat siklus pembacaan) untuk mencegah korosi probe.

  3. **All-in-One Mobile Ecosystem:** Menggabungkan kendali operasional IoT dengan fitur produktivitas & manajemen budidaya harian (penjadwalan pakan/perawatan, push notification, logbook pertumbuhan, dan kalkulator FCR/keuangan).

## 2. System Architecture & Tech Stack (Mobile First)

* **Microcontroller:** ESP32 DevKit V1 (30/38 Pin) — C++ (Arduino Framework / PlatformIO).

* **Mobile App Framework:** **React Native (Expo SDK / TypeScript)** dengan **Expo Router** (file-based navigation).

* **UI & Styling (Mobile):** **NativeWind (Tailwind CSS for React Native)**, **Lucide React Native** (icons), dan **React Native Gifted Charts / Victory Native** (untuk grafik telemetri).

* **Communication Protocol:**

  * **MQTT over WebSockets (`mqtt.js` / `sp-react-native-mqtt`)** terhubung ke HiveMQ Cloud / EMQX Broker untuk kontrol *real-time* (perintah tebar pakan manual, pembaruan jadwal/threshold) dan telemetri instan.

  * **Supabase JS Client (`@supabase/supabase-js` + `AsyncStorage`)** untuk autentikasi pengguna, penyimpanan log historis, dan sinkronisasi data produktivitas.

* **Mobile Native Features:** **Expo Notifications** (untuk *local & push notification* saat air keruh, stok pakan menipis, atau jadwal kuras kolam tiba) dan **Haptic Feedback (`expo-haptics`)** saat menekan tombol aksi.

## 3. Hardware Specification & ESP32 Pinout Mapping

Sistem beroperasi penuh menggunakan catu daya **Adaptor DC 5V 2A** (tanpa pompa air/relay, fokus pada sensor kolam & aktuator dispenser pakan di atas kolam).

| Komponen | Fungsi | Pin Modul | Pin ESP32 | Catatan Teknis |
| :--- | :--- | :--- | :--- | :--- |
| **OLED 0.96" I2C** | Tampilan status lokal (TDS, Suhu, NTU, Stok Pakan) | SDA / SCL | `GPIO 21` / `GPIO 22` | VCC ke `3.3V` |
| **DS18B20 Waterproof** | Sensor suhu air & kompensasi kalibrasi TDS | DATA | `GPIO 4` | Wajib pasang resistor pull-up `4.7kΩ` ke `3.3V` |
| **TDS Meter V1.0** | Sensor kepekatan zat terlarut / polutan (ppm) | AOUT | `GPIO 34` (ADC1) | Harus di ADC1 agar tidak konflik dengan Wi-Fi |
| **Turbidity Sensor** | Sensor kekeruhan air (NTU) | AOUT | `GPIO 35` (ADC1) | Gunakan pembagi tegangan jika output > 3.3V |
| **Ultrasonic HC-SR04** | Mengukur sisa tinggi stok pakan di tabung (%) | TRIG / ECHO | `GPIO 5` / `GPIO 18` | Dipasang di tutup tabung pakan menghadap bawah |
| **Servo MG996R** | Aktuator buka-tutup katup lontar pakan ikan | PWM Signal | `GPIO 13` | VCC wajib langsung ke **Adaptor 5V** (*common ground*) |
| **Buzzer Aktif 5V** | Alarm lokal saat air `DANGER` atau pakan < 15% | Positif (+) | `GPIO 27` | Negatif (-) ke `GND` |

## 4. Firmware Logic & Edge Computing Rules (ESP32)

AI harus memastikan kode firmware ESP32 mencakup aturan berikut:

1. **Signal Filtering & Calibration:**
   * Ambil 15 sampel pembacaan analog untuk TDS dan Turbidity, urutkan, buang nilai ekstrem (*median filter*), lalu hitung rata-ratanya.
   * Terapkan rumus kompensasi suhu pada TDS: `compensationCoefficient = 1.0 + 0.02 * (temperature - 25.0)`.

2. **Water Status Classification:**
   * `OPTIMAL` (Hijau): Semua parameter dalam batas aman preset.
   * `WARNING` (Kuning): Salah satu parameter mendekati batas ambang.
   * `DANGER` (Merah): Suhu ekstrem, kekeruhan tinggi, atau TDS melampaui batas maksimal.

3. **Feeding Execution & Safety Interlock:**
   * Jadwal pakan disimpan secara lokal di memori flash ESP32 (`Preferences` / `NVS`) agar tetap berjalan meskipun koneksi Wi-Fi terputus (*Edge Fail-Safe*).
   * Saat waktu jadwal tiba:
     * Cek status `auto_hold_feeding` dan status kualitas air.
     * Jika `auto_hold_feeding == true` DAN status air == `DANGER`, **batalkan putaran servo**, bunyikan buzzer peringatan, dan publish event `FEEDING_DELAYED` ke MQTT.
     * Jika aman, putar Servo MG996R membuka katup selama `duration_ms` sesuai ukuran porsi (`SMALL`, `MEDIUM`, `LARGE`), tutup kembali, lalu baca ulang sensor ultrasonik untuk memperbarui `feed_stock_percentage`.

## 5. MQTT Topic Structure

Gunakan prefix `aquaguard/{device_id}/`:

* `aquaguard/{device_id}/telemetry` *(Publish by ESP32 setiap 5–10 detik)*:
  ```json
  {
    "temp_c": 26.5,
    "tds_ppm": 240,
    "turbidity_ntu": 12.4,
    "feed_stock_pct": 78,
    "water_status": "OPTIMAL",
    "timestamp": 1733180000
  }
  ```

* `aquaguard/{device_id}/command` *(Subscribe by ESP32 dari Mobile App)*:
  ```json
  {
    "action": "FEED_NOW",
    "portion": "MEDIUM"
  }
  ```

* `aquaguard/{device_id}/config` *(Subscribe by ESP32 - Retained Message)*:
  Menyinkronkan batas threshold (`max_tds`, `max_turbidity`, `min_temp`, `max_temp`), `auto_hold_feeding` (boolean), dan array `feeding_schedules` (`["07:00", "17:00"]`).

* `aquaguard/{device_id}/events` *(Publish by ESP32)*:
  Mencatat log kejadian penting untuk memicu notifikasi HP: `FEEDING_SUCCESS`, `FEEDING_DELAYED_BAD_WATER`, `LOW_FEED_ALERT`, `WATER_DANGER_ALERT`.

## 6. Database Schema (Supabase / PostgreSQL)

Bangun skema tabel berikut untuk mendukung integrasi IoT dan aktivitas pengguna:

1. **`devices`**: `id` (UUID), `user_id` (FK), `device_code` (String), `pond_name` (String), `preset_mode` (Enum: `KOI_HIAS`, `LELE_BIOFLOK`, `NILA_GURAME`, `CUSTOM`), `auto_hold_feeding` (Boolean), `thresholds` (JSONB), `created_at`.
2. **`telemetry_logs`**: `id` (BigInt), `device_id` (FK), `temp_c` (Float), `tds_ppm` (Float), `turbidity_ntu` (Float), `feed_stock_pct` (Int), `water_status` (String), `recorded_at` (Timestamp).
3. **`feeding_schedules`**: `id` (UUID), `device_id` (FK), `feed_time` (Time), `portion_size` (Enum: `SMALL`, `MEDIUM`, `LARGE`), `grams_estimate` (Int), `is_active` (Boolean).
4. **`feeding_logs`**: `id` (UUID), `device_id` (FK), `trigger_type` (Enum: `SCHEDULED`, `MANUAL_APP`), `status` (Enum: `EXECUTED`, `DELAYED_WATER_DANGER`), `grams_dispensed` (Int), `notes` (Text), `created_at`.
5. **`pond_activities` (Productivity & Reminder)**: `id` (UUID), `device_id` (FK), `title` (String - misal: "Kuras Air 30%", "Cek Filter"), `category` (Enum: `MAINTENANCE`, `HARVEST`, `HEALTH_CHECK`), `due_date` (Date), `is_completed` (Boolean).
6. **`pond_finances` (Expense & FCR Tracker)**: `id` (UUID), `device_id` (FK), `transaction_type` (Enum: `EXPENSE`, `INCOME`), `category` (Enum: `FEED_PURCHASE`, `FISH_SEED`, `VITAMIN_MEDICINE`, `HARVEST_SALE`), `amount_idr` (Numeric), `weight_kg` (Float, nullable), `notes` (Text), `transaction_date` (Date).

## 7. Mobile App Navigation & UI/UX Requirements (React Native)

Gunakan **Bottom Tab Navigation** (4 Tab Utama) dengan dukungan `SafeAreaView` dan *Pull-to-Refresh*:

### Tab 1: Beranda (`Dashboard`) — IoT Operations
* **Water Health Status Banner:** Kartu indikator visual besar (`OPTIMAL` = Hijau, `WARNING` = Kuning, `DANGER` = Merah) beserta saran tindakan singkat dalam bahasa sehari-hari.
* **2x2 Sensor Metric Grid:** Kartu nilai *real-time* untuk Suhu Air (°C), TDS (ppm), Kekeruhan (NTU), dan Progress Bar Sisa Stok Pakan (%).
* **Mobile Telemetry Chart:** Grafik garis interaktif untuk melihat tren suhu/TDS/kekeruhan (filter 1 Jam, 24 Jam, 7 Hari).
* **Quick Action Floating / Card:**
  * Tombol tekan **"Beri Pakan Sekarang" (*Feed Now*)** dengan *Bottom Sheet* pilihan porsi (`Kecil`, `Sedang`, `Besar`) dan *haptic feedback*.
  * Switch **"Smart Safety Interlock"** (Tunda pakan otomatis jika air buruk).

### Tab 2: Pakan & Otomasi (`Feeding`)
* **Schedule List & Modal Tambah Jadwal:** Daftar jam pemberian pakan harian (dengan *switch* aktif/nonaktif tiap jadwal) dan *time picker* native untuk menambah jadwal baru.
* **Activity & Event Timeline:** Riwayat pemberian pakan (*Feeding History*) yang membedakan mana jadwal yang berhasil dieksekusi dan mana yang ditunda otomatis akibat kualitas air buruk.

### Tab 3: Manajemen Kolam (`Manager`) — Productivity & Finance
* **Maintenance & Task Checklist:** Daftar pengingat perawatan kolam (ganti air parsial, bersihkan sensor, isi ulang tabung pakan) terintegrasi dengan pengingat lokal HP.
* **Kalkulator Budidaya & FCR:** Menghitung total pakan terpakai otomatis dari `feeding_logs`, membandingkannya dengan target bobot panen, serta kalkulator dosis garam ikan/obat per liter air.
* **Catatan Keuangan Kolam:** Pencatatan pengeluaran (beli pakan, bibit, vitamin) vs pemasukan panen dengan ringkasan saldo/keuntungan.

### Tab 4: Pengaturan Alat (`Settings`)
* **1-Klik Preset Ikan:** Pilihan profil parameter ideal (*Ikan Koi/Hias*, *Lele Bioflok*, *Nila/Gurame*, atau *Custom*) yang langsung mengirim konfigurasi threshold ke ESP32 via MQTT.
* **Kalibrasi & Status Koneksi:** Indikator status koneksi broker MQTT (`Connected` / `Reconnecting`), pengaturan batas peringatan stok pakan minimum, dan ID perangkat ESP32.

## 8. Development Milestones for AI Assistant

1. **Step 1:** Inisialisasi proyek **Expo (React Native + TypeScript)** dengan **Expo Router**, **NativeWind (Tailwind CSS)**, **Supabase JS Client (`AsyncStorage`)**, dan konfigurasi polyfill untuk **MQTT over WebSockets** di React Native.
2. **Step 2:** Buat skema SQL Supabase beserta *Row Level Security (RLS)* dan *seed data* simulasi telemetri agar aplikasi mobile langsung menampilkan data saat dijalankan di Expo Go.
3. **Step 3:** Bangun struktur 4 Bottom Tabs (`Dashboard`, `Feeding`, `Manager`, `Settings`), komponen kartu sensor, grafik telemetri mobile, dan *Bottom Sheet* kontrol *Feed Now* + *Preset Ikan*.
4. **Step 4:** Implementasikan fitur pendukung aktivitas (*Feeding Scheduler*, *Maintenance Checklist* dengan *Expo Notifications*, *Kalkulator FCR & Keuangan Kolam*).
5. **Step 5:** Tulis kode lengkap firmware C++ ESP32 (`main.ino`) yang terhubung dengan topik MQTT dan pinout sesuai Bagian 3 & 4.