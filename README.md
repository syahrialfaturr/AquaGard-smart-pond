# AquaGuard Smart Pond

Sistem monitoring kualitas air kolam ikan dan pemberi pakan otomatis berbasis **ESP32** dan aplikasi mobile **React Native (Expo)**, terhubung secara *real-time* via **MQTT over WebSockets** dan **Supabase**.

## Fitur Utama

* **Monitoring Real-Time:** Pantau suhu air, TDS (ppm), kekeruhan (NTU), dan sisa stok pakan tabung (%) langsung dari aplikasi beserta status koneksi perangkat (`Online`/`Offline`).
* **Smart Safety Interlock (`Auto-Hold Feeding`):** Jika kualitas air berstatus `DANGER`, ESP32 otomatis menunda jadwal pakan, membunyikan buzzer, menampilkan peringatan di OLED, dan mengirim notifikasi ke HP.
* **Kontrol Pakan & Jadwal:** Atur jadwal pakan harian (jam & porsi Kecil/Sedang/Besar), atau beri pakan manual lewat tombol **Beri Pakan Sekarang**.
* **Manajemen & Keuangan Kolam:** Kalkulator FCR otomatis dari riwayat putaran servo, pencatat pengeluaran/pemasukan budidaya, dan *Smart Reminder* perawatan kolam.
* **1-Klik Preset Ikan:** Profil parameter cepat untuk *Ikan Koi / Hias*, *Lele Bioflok*, dan *Nila / Gurame*.
* **Notifikasi Lokal (`expo-notifications`):** Peringatan langsung di HP saat air berstatus bahaya atau stok pakan di bawah 15%.

## Tech Stack

* **Mobile App:** React Native, Expo (SDK 58), Expo Router, TypeScript
* **Komunikasi IoT:** MQTT over WebSockets (`mqtt`)
* **Database:** Supabase (PostgreSQL + `AsyncStorage`)
* **Firmware:** ESP32 DevKit V1 (C++ Arduino Framework)

## Cara Menjalankan

### 1. Database Supabase
Jalankan isi file [`supabase/schema.sql`](supabase/schema.sql) di **SQL Editor** Supabase untuk membuat tabel dan data awal.

### 2. Aplikasi Mobile (Expo)
```bash
npm install
cp .env.example .env
```
Isi `.env` dengan kredensial Supabase dan broker MQTT WebSocket Anda (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_MQTT_BROKER_URL`, dan `EXPO_PUBLIC_DEVICE_ID`), lalu jalankan:
```bash
npx expo start
```

### 3. Firmware ESP32
Buka [`firmware/aquaguard_esp32.ino`](firmware/aquaguard_esp32.ino) di Arduino IDE / PlatformIO, sesuaikan Wi-Fi, broker MQTT, dan `DEVICE_ID`, lalu upload ke ESP32. Daftar library dan pinout ada di [`firmware/README.md`](firmware/README.md).
