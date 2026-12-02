import { SensorThresholds } from '@/types/sensor';

export type FishPresetMode =
  | 'KOI_HIAS'
  | 'LELE_BIOFLOK'
  | 'NILA_GURAME'
  | 'CUSTOM';

export interface FishPresetConfig {
  mode: FishPresetMode;
  label: string;
  subtitle: string;
  thresholds: SensorThresholds;
}

export type ActivityCategory = 'MAINTENANCE' | 'HARVEST' | 'HEALTH_CHECK';

export interface PondActivityItem {
  id: string;
  title: string;
  category: ActivityCategory;
  dueDate: string; // YYYY-MM-DD
  isCompleted: boolean;
}

export type FinanceTransactionType = 'EXPENSE' | 'INCOME';

export type FinanceCategory =
  | 'FEED_PURCHASE'
  | 'FISH_SEED'
  | 'VITAMIN_MEDICINE'
  | 'ELECTRICITY'
  | 'HARVEST_SALE';

export interface PondFinanceItem {
  id: string;
  transactionType: FinanceTransactionType;
  category: FinanceCategory;
  amountIdr: number;
  weightKg?: number | null;
  notes: string;
  transactionDate: string; // YYYY-MM-DD
}
