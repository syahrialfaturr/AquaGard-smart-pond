-- AquaGuard Smart Pond - Supabase PostgreSQL Schema & Seed Data
-- Run this script in the Supabase SQL Editor.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
DO $$ BEGIN
  CREATE TYPE preset_mode_enum AS ENUM ('KOI_HIAS', 'LELE_BIOFLOK', 'NILA_GURAME', 'CUSTOM');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE portion_size_enum AS ENUM ('SMALL', 'MEDIUM', 'LARGE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE feeding_trigger_enum AS ENUM ('SCHEDULED', 'MANUAL_APP');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE feeding_status_enum AS ENUM ('EXECUTED', 'DELAYED_WATER_DANGER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE activity_category_enum AS ENUM ('MAINTENANCE', 'HARVEST', 'HEALTH_CHECK');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE finance_type_enum AS ENUM ('EXPENSE', 'INCOME');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE finance_category_enum AS ENUM ('FEED_PURCHASE', 'FISH_SEED', 'VITAMIN_MEDICINE', 'ELECTRICITY', 'HARVEST_SALE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. devices
CREATE TABLE IF NOT EXISTS public.devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  device_code TEXT UNIQUE NOT NULL,
  pond_name TEXT NOT NULL DEFAULT 'My Smart Pond',
  preset_mode preset_mode_enum NOT NULL DEFAULT 'KOI_HIAS',
  auto_hold_feeding BOOLEAN NOT NULL DEFAULT TRUE,
  thresholds JSONB NOT NULL DEFAULT '{"minTemperature": 24.0, "maxTemperature": 30.0, "maxTds": 500, "maxTurbidity": 25}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. telemetry_logs
CREATE TABLE IF NOT EXISTS public.telemetry_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  temp_c DOUBLE PRECISION NOT NULL,
  tds_ppm DOUBLE PRECISION NOT NULL,
  turbidity_ntu DOUBLE PRECISION NOT NULL,
  feed_stock_pct INTEGER NOT NULL CHECK (feed_stock_pct >= 0 AND feed_stock_pct <= 100),
  water_status TEXT NOT NULL CHECK (water_status IN ('OPTIMAL', 'WARNING', 'DANGER')),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_telemetry_logs_device_time
  ON public.telemetry_logs (device_id, recorded_at DESC);

-- 3. feeding_schedules
CREATE TABLE IF NOT EXISTS public.feeding_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  feed_time TIME NOT NULL,
  portion_size portion_size_enum NOT NULL DEFAULT 'MEDIUM',
  grams_estimate INTEGER NOT NULL DEFAULT 60,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 4. feeding_logs
CREATE TABLE IF NOT EXISTS public.feeding_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  trigger_type feeding_trigger_enum NOT NULL,
  status feeding_status_enum NOT NULL,
  grams_dispensed INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feeding_logs_device_time
  ON public.feeding_logs (device_id, created_at DESC);

-- 5. pond_activities
CREATE TABLE IF NOT EXISTS public.pond_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category activity_category_enum NOT NULL DEFAULT 'MAINTENANCE',
  due_date DATE NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE
);

-- 6. pond_finances
CREATE TABLE IF NOT EXISTS public.pond_finances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  transaction_type finance_type_enum NOT NULL,
  category finance_category_enum NOT NULL,
  amount_idr NUMERIC(14, 2) NOT NULL,
  weight_kg DOUBLE PRECISION,
  notes TEXT,
  transaction_date DATE NOT NULL DEFAULT CURRENT_DATE
);

-- Row Level Security (RLS)
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemetry_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feeding_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feeding_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pond_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pond_finances ENABLE ROW LEVEL SECURITY;

-- Policies: Allow authenticated owners OR anonymous demo access when user_id IS NULL
CREATE POLICY "devices_owner_or_demo_select" ON public.devices
  FOR SELECT USING (user_id IS NULL OR auth.uid() = user_id);
CREATE POLICY "devices_owner_or_demo_insert" ON public.devices
  FOR INSERT WITH CHECK (user_id IS NULL OR auth.uid() = user_id);
CREATE POLICY "devices_owner_or_demo_update" ON public.devices
  FOR UPDATE USING (user_id IS NULL OR auth.uid() = user_id);

CREATE POLICY "telemetry_access" ON public.telemetry_logs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.devices d
      WHERE d.id = telemetry_logs.device_id
        AND (d.user_id IS NULL OR d.user_id = auth.uid())
    )
  );

CREATE POLICY "schedules_access" ON public.feeding_schedules
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.devices d
      WHERE d.id = feeding_schedules.device_id
        AND (d.user_id IS NULL OR d.user_id = auth.uid())
    )
  );

CREATE POLICY "feeding_logs_access" ON public.feeding_logs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.devices d
      WHERE d.id = feeding_logs.device_id
        AND (d.user_id IS NULL OR d.user_id = auth.uid())
    )
  );

CREATE POLICY "pond_activities_access" ON public.pond_activities
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.devices d
      WHERE d.id = pond_activities.device_id
        AND (d.user_id IS NULL OR d.user_id = auth.uid())
    )
  );

CREATE POLICY "pond_finances_access" ON public.pond_finances
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.devices d
      WHERE d.id = pond_finances.device_id
        AND (d.user_id IS NULL OR d.user_id = auth.uid())
    )
  );

-- Seed Initial Device & Sample Records
INSERT INTO public.devices (device_code, pond_name, preset_mode, auto_hold_feeding, thresholds)
VALUES (
  'AG-ESP32-V1-0042',
  'Kolam Koi Utama',
  'KOI_HIAS',
  TRUE,
  '{"minTemperature": 24.0, "maxTemperature": 30.0, "maxTds": 500, "maxTurbidity": 25}'::jsonb
)
ON CONFLICT (device_code) DO NOTHING;

DO $$
DECLARE
  v_device_id UUID;
BEGIN
  SELECT id INTO v_device_id FROM public.devices WHERE device_code = 'AG-ESP32-V1-0042' LIMIT 1;

  IF v_device_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.telemetry_logs WHERE device_id = v_device_id) THEN
      INSERT INTO public.telemetry_logs (device_id, temp_c, tds_ppm, turbidity_ntu, feed_stock_pct, water_status, recorded_at)
      VALUES
        (v_device_id, 26.8, 245, 11.2, 82, 'OPTIMAL', NOW() - INTERVAL '4 hours'),
        (v_device_id, 27.1, 248, 11.8, 80, 'OPTIMAL', NOW() - INTERVAL '2 hours'),
        (v_device_id, 26.5, 240, 12.4, 78, 'OPTIMAL', NOW() - INTERVAL '10 minutes');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.feeding_schedules WHERE device_id = v_device_id) THEN
      INSERT INTO public.feeding_schedules (device_id, feed_time, portion_size, grams_estimate, is_active)
      VALUES
        (v_device_id, '07:00:00', 'MEDIUM', 60, TRUE),
        (v_device_id, '12:30:00', 'SMALL', 35, FALSE),
        (v_device_id, '17:00:00', 'MEDIUM', 60, TRUE);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.feeding_logs WHERE device_id = v_device_id) THEN
      INSERT INTO public.feeding_logs (device_id, trigger_type, status, grams_dispensed, notes, created_at)
      VALUES
        (v_device_id, 'SCHEDULED', 'EXECUTED', 60, 'Jadwal pagi berhasil dieksekusi (air OPTIMAL).', NOW() - INTERVAL '6 hours'),
        (v_device_id, 'MANUAL_APP', 'EXECUTED', 35, 'Pemberian pakan manual dari aplikasi.', NOW() - INTERVAL '1 day');
    END IF;
  END IF;
END $$;
