export type PortionSize = 'Small' | 'Medium' | 'Large';

export type FeedingType = 'Scheduled' | 'Manual' | 'Interlock Check';

export type FeedingResultStatus =
  | 'Executed'
  | 'Simulated'
  | 'Delayed (Interlock)'
  | 'Cancelled';

export interface FeedingSchedule {
  id: string;
  time24: string; // HH:mm format, e.g. "07:00"
  timeLabel: string; // Formatted, e.g. "07:00 AM"
  portion: PortionSize;
  active: boolean;
  label?: string;
}

export interface FeedingHistoryItem {
  id: string;
  executedAt: string;
  type: FeedingType;
  portion: PortionSize;
  status: FeedingResultStatus;
  note: string;
}

export interface InterlockEvaluation {
  enabled: boolean;
  permitted: boolean;
  stateLabel: string;
  reason: string;
  breachedParameters: string[];
  evaluatedAt: string;
}
