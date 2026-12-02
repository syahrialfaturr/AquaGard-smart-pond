import { WaterStatusLevel } from '@/constants/colors';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { formatTime24To12 } from '@/services/mockService';
import {
  FeedingHistoryItem,
  FeedingResultStatus,
  FeedingSchedule,
  FeedingType,
  PortionSize,
} from '@/types/feeding';
import {
  ActivityCategory,
  FinanceCategory,
  FinanceTransactionType,
  FishPresetMode,
  PondActivityItem,
  PondFinanceItem,
} from '@/types/manager';
import { SensorThresholds } from '@/types/sensor';

export interface SupabaseDeviceRecord {
  id: string;
  device_code: string;
  pond_name: string;
  preset_mode: FishPresetMode;
  auto_hold_feeding: boolean;
  thresholds: SensorThresholds;
}

export interface SupabaseTelemetryRow {
  id: number;
  device_id: string;
  temp_c: number;
  tds_ppm: number;
  turbidity_ntu: number;
  feed_stock_pct: number;
  water_status: WaterStatusLevel;
  recorded_at: string;
}

const PORTION_TO_DB: Record<PortionSize, 'SMALL' | 'MEDIUM' | 'LARGE'> = {
  Small: 'SMALL',
  Medium: 'MEDIUM',
  Large: 'LARGE',
};

const DB_TO_PORTION: Record<string, PortionSize> = {
  SMALL: 'Small',
  MEDIUM: 'Medium',
  LARGE: 'Large',
};

const PORTION_GRAMS: Record<PortionSize, number> = {
  Small: 35,
  Medium: 60,
  Large: 95,
};

function formatTimestampLabel(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function mapDbFeedingStatus(status: string): FeedingResultStatus {
  if (status === 'DELAYED_WATER_DANGER') return 'Delayed (Interlock)';
  return 'Executed';
}

function mapDbTriggerType(trigger: string): FeedingType {
  if (trigger === 'MANUAL_APP') return 'Manual';
  return 'Scheduled';
}

export async function fetchOrCreateDevice(
  deviceCode: string
): Promise<SupabaseDeviceRecord | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('devices')
    .select('id, device_code, pond_name, preset_mode, auto_hold_feeding, thresholds')
    .eq('device_code', deviceCode)
    .maybeSingle();

  if (error) {
    console.warn('[Supabase] fetchOrCreateDevice select error:', error.message);
    return null;
  }

  if (data) {
    return data as SupabaseDeviceRecord;
  }

  const { data: created, error: insertError } = await supabase
    .from('devices')
    .insert({
      device_code: deviceCode,
      pond_name: 'My Smart Pond',
      preset_mode: 'KOI_HIAS',
      auto_hold_feeding: true,
      thresholds: {
        minTemperature: 24.0,
        maxTemperature: 30.0,
        maxTds: 500,
        maxTurbidity: 25,
      },
    })
    .select('id, device_code, pond_name, preset_mode, auto_hold_feeding, thresholds')
    .single();

  if (insertError) {
    console.warn('[Supabase] fetchOrCreateDevice insert error:', insertError.message);
    return null;
  }

  return created as SupabaseDeviceRecord;
}

export async function fetchLatestTelemetry(
  deviceUuid: string
): Promise<SupabaseTelemetryRow | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('telemetry_logs')
    .select('id, device_id, temp_c, tds_ppm, turbidity_ntu, feed_stock_pct, water_status, recorded_at')
    .eq('device_id', deviceUuid)
    .order('recorded_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.warn('[Supabase] fetchLatestTelemetry error:', error.message);
    return null;
  }

  return data as SupabaseTelemetryRow | null;
}

export async function insertTelemetryLog(input: {
  deviceUuid: string;
  temp_c: number;
  tds_ppm: number;
  turbidity_ntu: number;
  feed_stock_pct: number;
  water_status: WaterStatusLevel;
  recorded_at?: string;
}): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;

  const { error } = await supabase.from('telemetry_logs').insert({
    device_id: input.deviceUuid,
    temp_c: input.temp_c,
    tds_ppm: input.tds_ppm,
    turbidity_ntu: input.turbidity_ntu,
    feed_stock_pct: Math.max(0, Math.min(100, Math.round(input.feed_stock_pct))),
    water_status: input.water_status,
    recorded_at: input.recorded_at ?? new Date().toISOString(),
  });

  if (error) {
    console.warn('[Supabase] insertTelemetryLog error:', error.message);
    return false;
  }

  return true;
}

export async function fetchFeedingSchedules(
  deviceUuid: string
): Promise<FeedingSchedule[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase
    .from('feeding_schedules')
    .select('id, feed_time, portion_size, grams_estimate, is_active')
    .eq('device_id', deviceUuid)
    .order('feed_time', { ascending: true });

  if (error) {
    console.warn('[Supabase] fetchFeedingSchedules error:', error.message);
    return [];
  }

  return (data ?? []).map((row) => {
    const time24 = String(row.feed_time).slice(0, 5);
    return {
      id: row.id,
      time24,
      timeLabel: formatTime24To12(time24),
      portion: DB_TO_PORTION[row.portion_size] ?? 'Medium',
      active: Boolean(row.is_active),
    };
  });
}

export async function createFeedingSchedule(
  deviceUuid: string,
  input: { time24: string; portion: PortionSize; active: boolean }
): Promise<FeedingSchedule | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('feeding_schedules')
    .insert({
      device_id: deviceUuid,
      feed_time: `${input.time24}:00`,
      portion_size: PORTION_TO_DB[input.portion],
      grams_estimate: PORTION_GRAMS[input.portion],
      is_active: input.active,
    })
    .select('id, feed_time, portion_size, is_active')
    .single();

  if (error || !data) {
    console.warn('[Supabase] createFeedingSchedule error:', error?.message);
    return null;
  }

  const time24 = String(data.feed_time).slice(0, 5);
  return {
    id: data.id,
    time24,
    timeLabel: formatTime24To12(time24),
    portion: DB_TO_PORTION[data.portion_size] ?? input.portion,
    active: Boolean(data.is_active),
  };
}

export async function updateFeedingScheduleRow(
  scheduleId: string,
  input: { time24: string; portion: PortionSize; active: boolean }
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;

  const { error } = await supabase
    .from('feeding_schedules')
    .update({
      feed_time: `${input.time24}:00`,
      portion_size: PORTION_TO_DB[input.portion],
      grams_estimate: PORTION_GRAMS[input.portion],
      is_active: input.active,
    })
    .eq('id', scheduleId);

  if (error) {
    console.warn('[Supabase] updateFeedingScheduleRow error:', error.message);
    return false;
  }

  return true;
}

export async function deleteFeedingScheduleRow(
  scheduleId: string
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;

  const { error } = await supabase
    .from('feeding_schedules')
    .delete()
    .eq('id', scheduleId);

  if (error) {
    console.warn('[Supabase] deleteFeedingScheduleRow error:', error.message);
    return false;
  }

  return true;
}

export async function fetchFeedingLogs(
  deviceUuid: string,
  limit = 20
): Promise<FeedingHistoryItem[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase
    .from('feeding_logs')
    .select('id, trigger_type, status, grams_dispensed, notes, created_at')
    .eq('device_id', deviceUuid)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.warn('[Supabase] fetchFeedingLogs error:', error.message);
    return [];
  }

  return (data ?? []).map((row) => {
    const grams = Number(row.grams_dispensed ?? 0);
    const portion: PortionSize =
      grams >= 80 ? 'Large' : grams <= 40 && grams > 0 ? 'Small' : 'Medium';

    return {
      id: row.id,
      executedAt: formatTimestampLabel(row.created_at),
      type: mapDbTriggerType(row.trigger_type),
      portion,
      status: mapDbFeedingStatus(row.status),
      note: row.notes ?? '',
    };
  });
}

export async function insertFeedingLog(input: {
  deviceUuid: string;
  trigger_type: 'SCHEDULED' | 'MANUAL_APP';
  status: 'EXECUTED' | 'DELAYED_WATER_DANGER';
  grams_dispensed: number;
  notes: string;
}): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;

  const { error } = await supabase.from('feeding_logs').insert({
    device_id: input.deviceUuid,
    trigger_type: input.trigger_type,
    status: input.status,
    grams_dispensed: input.grams_dispensed,
    notes: input.notes,
  });

  if (error) {
    console.warn('[Supabase] insertFeedingLog error:', error.message);
    return false;
  }

  return true;
}

export async function updateDeviceSettings(
  deviceUuid: string,
  patch: {
    pond_name?: string;
    preset_mode?: FishPresetMode;
    auto_hold_feeding?: boolean;
    thresholds?: SensorThresholds;
  }
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;

  const { error } = await supabase
    .from('devices')
    .update(patch)
    .eq('id', deviceUuid);

  if (error) {
    console.warn('[Supabase] updateDeviceSettings error:', error.message);
    return false;
  }

  return true;
}

export async function fetchTotalGramsDispensed(
  deviceUuid: string
): Promise<{ totalGrams: number; executedCount: number }> {
  if (!isSupabaseConfigured || !supabase) {
    return { totalGrams: 0, executedCount: 0 };
  }

  const { data, error } = await supabase
    .from('feeding_logs')
    .select('grams_dispensed')
    .eq('device_id', deviceUuid)
    .eq('status', 'EXECUTED');

  if (error) {
    console.warn('[Supabase] fetchTotalGramsDispensed error:', error.message);
    return { totalGrams: 0, executedCount: 0 };
  }

  const rows = data ?? [];
  const totalGrams = rows.reduce(
    (sum, r) => sum + Number(r.grams_dispensed ?? 0),
    0
  );
  return { totalGrams, executedCount: rows.length };
}

export async function fetchPondActivities(
  deviceUuid: string
): Promise<PondActivityItem[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase
    .from('pond_activities')
    .select('id, title, category, due_date, is_completed')
    .eq('device_id', deviceUuid)
    .order('due_date', { ascending: true });

  if (error) {
    console.warn('[Supabase] fetchPondActivities error:', error.message);
    return [];
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category as ActivityCategory,
    dueDate: String(row.due_date),
    isCompleted: Boolean(row.is_completed),
  }));
}

export async function createPondActivity(
  deviceUuid: string,
  input: { title: string; category: ActivityCategory; dueDate: string }
): Promise<PondActivityItem | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('pond_activities')
    .insert({
      device_id: deviceUuid,
      title: input.title,
      category: input.category,
      due_date: input.dueDate,
      is_completed: false,
    })
    .select('id, title, category, due_date, is_completed')
    .single();

  if (error || !data) {
    console.warn('[Supabase] createPondActivity error:', error?.message);
    return null;
  }

  return {
    id: data.id,
    title: data.title,
    category: data.category as ActivityCategory,
    dueDate: String(data.due_date),
    isCompleted: Boolean(data.is_completed),
  };
}

export async function togglePondActivityRow(
  activityId: string,
  isCompleted: boolean
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;

  const { error } = await supabase
    .from('pond_activities')
    .update({ is_completed: isCompleted })
    .eq('id', activityId);

  if (error) {
    console.warn('[Supabase] togglePondActivityRow error:', error.message);
    return false;
  }
  return true;
}

export async function deletePondActivityRow(
  activityId: string
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;

  const { error } = await supabase
    .from('pond_activities')
    .delete()
    .eq('id', activityId);

  if (error) {
    console.warn('[Supabase] deletePondActivityRow error:', error.message);
    return false;
  }
  return true;
}

export async function fetchPondFinances(
  deviceUuid: string
): Promise<PondFinanceItem[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase
    .from('pond_finances')
    .select('id, transaction_type, category, amount_idr, weight_kg, notes, transaction_date')
    .eq('device_id', deviceUuid)
    .order('transaction_date', { ascending: false });

  if (error) {
    console.warn('[Supabase] fetchPondFinances error:', error.message);
    return [];
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    transactionType: row.transaction_type as FinanceTransactionType,
    category: row.category as FinanceCategory,
    amountIdr: Number(row.amount_idr ?? 0),
    weightKg: row.weight_kg !== null ? Number(row.weight_kg) : null,
    notes: row.notes ?? '',
    transactionDate: String(row.transaction_date),
  }));
}

export async function createPondFinance(
  deviceUuid: string,
  input: {
    transactionType: FinanceTransactionType;
    category: FinanceCategory;
    amountIdr: number;
    weightKg?: number | null;
    notes: string;
    transactionDate: string;
  }
): Promise<PondFinanceItem | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('pond_finances')
    .insert({
      device_id: deviceUuid,
      transaction_type: input.transactionType,
      category: input.category,
      amount_idr: input.amountIdr,
      weight_kg: input.weightKg ?? null,
      notes: input.notes,
      transaction_date: input.transactionDate,
    })
    .select('id, transaction_type, category, amount_idr, weight_kg, notes, transaction_date')
    .single();

  if (error || !data) {
    console.warn('[Supabase] createPondFinance error:', error?.message);
    return null;
  }

  return {
    id: data.id,
    transactionType: data.transaction_type as FinanceTransactionType,
    category: data.category as FinanceCategory,
    amountIdr: Number(data.amount_idr ?? 0),
    weightKg: data.weight_kg !== null ? Number(data.weight_kg) : null,
    notes: data.notes ?? '',
    transactionDate: String(data.transaction_date),
  };
}

export async function deletePondFinanceRow(financeId: string): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;

  const { error } = await supabase
    .from('pond_finances')
    .delete()
    .eq('id', financeId);

  if (error) {
    console.warn('[Supabase] deletePondFinanceRow error:', error.message);
    return false;
  }
  return true;
}
