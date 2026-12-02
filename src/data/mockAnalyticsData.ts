import { HistoryPoint, SensorKey, TimeRangeFilter } from '@/types/sensor';

export interface FeedingActivityPoint {
  label: string;
  completedCount: number;
  delayedCount: number;
  detail: string;
}

export const MOCK_SENSOR_SERIES: Record<
  SensorKey,
  Record<TimeRangeFilter, HistoryPoint[]>
> = {
  temperature: {
    '24h': [
      { label: '00:00', timestamp: '00:00', value: 27.6 },
      { label: '04:00', timestamp: '04:00', value: 27.3 },
      { label: '08:00', timestamp: '08:00', value: 27.8 },
      { label: '12:00', timestamp: '12:00', value: 28.9 },
      { label: '16:00', timestamp: '16:00', value: 29.1 },
      { label: '20:00', timestamp: '20:00', value: 28.5 },
    ],
    '7d': [
      { label: 'Mon', timestamp: 'Monday avg', value: 28.1 },
      { label: 'Tue', timestamp: 'Tuesday avg', value: 28.4 },
      { label: 'Wed', timestamp: 'Wednesday avg', value: 28.0 },
      { label: 'Thu', timestamp: 'Thursday avg', value: 28.7 },
      { label: 'Fri', timestamp: 'Friday avg', value: 29.0 },
      { label: 'Sat', timestamp: 'Saturday avg', value: 28.6 },
      { label: 'Sun', timestamp: 'Today avg', value: 28.5 },
    ],
    '30d': [
      { label: 'W1', timestamp: 'Week 1 avg', value: 27.9 },
      { label: 'W2', timestamp: 'Week 2 avg', value: 28.3 },
      { label: 'W3', timestamp: 'Week 3 avg', value: 28.8 },
      { label: 'W4', timestamp: 'Week 4 avg', value: 28.4 },
      { label: 'Now', timestamp: 'Current avg', value: 28.5 },
    ],
  },
  tds: {
    '24h': [
      { label: '00:00', timestamp: '00:00', value: 244 },
      { label: '04:00', timestamp: '04:00', value: 246 },
      { label: '08:00', timestamp: '08:00', value: 254 },
      { label: '12:00', timestamp: '12:00', value: 258 },
      { label: '16:00', timestamp: '16:00', value: 252 },
      { label: '20:00', timestamp: '20:00', value: 250 },
    ],
    '7d': [
      { label: 'Mon', timestamp: 'Monday avg', value: 238 },
      { label: 'Tue', timestamp: 'Tuesday avg', value: 242 },
      { label: 'Wed', timestamp: 'Wednesday avg', value: 248 },
      { label: 'Thu', timestamp: 'Thursday avg', value: 255 },
      { label: 'Fri', timestamp: 'Friday avg', value: 260 },
      { label: 'Sat', timestamp: 'Saturday avg', value: 253 },
      { label: 'Sun', timestamp: 'Today avg', value: 250 },
    ],
    '30d': [
      { label: 'W1', timestamp: 'Week 1 avg', value: 230 },
      { label: 'W2', timestamp: 'Week 2 avg', value: 241 },
      { label: 'W3', timestamp: 'Week 3 avg', value: 258 },
      { label: 'W4', timestamp: 'Week 4 avg', value: 249 },
      { label: 'Now', timestamp: 'Current avg', value: 250 },
    ],
  },
  turbidity: {
    '24h': [
      { label: '00:00', timestamp: '00:00', value: 14 },
      { label: '04:00', timestamp: '04:00', value: 13 },
      { label: '08:00', timestamp: '08:00', value: 16 },
      { label: '12:00', timestamp: '12:00', value: 17 },
      { label: '16:00', timestamp: '16:00', value: 16 },
      { label: '20:00', timestamp: '20:00', value: 15 },
    ],
    '7d': [
      { label: 'Mon', timestamp: 'Monday avg', value: 13 },
      { label: 'Tue', timestamp: 'Tuesday avg', value: 14 },
      { label: 'Wed', timestamp: 'Wednesday avg', value: 15 },
      { label: 'Thu', timestamp: 'Thursday avg', value: 18 },
      { label: 'Fri', timestamp: 'Friday avg', value: 21 },
      { label: 'Sat', timestamp: 'Saturday avg', value: 16 },
      { label: 'Sun', timestamp: 'Today avg', value: 15 },
    ],
    '30d': [
      { label: 'W1', timestamp: 'Week 1 avg', value: 12 },
      { label: 'W2', timestamp: 'Week 2 avg', value: 14 },
      { label: 'W3', timestamp: 'Week 3 avg', value: 19 },
      { label: 'W4', timestamp: 'Week 4 avg', value: 16 },
      { label: 'Now', timestamp: 'Current avg', value: 15 },
    ],
  },
};

export const MOCK_FEEDING_ACTIVITY: Record<
  TimeRangeFilter,
  FeedingActivityPoint[]
> = {
  '24h': [
    { label: '00:00', completedCount: 0, delayedCount: 0, detail: 'No schedule' },
    { label: '07:00', completedCount: 1, delayedCount: 0, detail: 'Morning Medium' },
    { label: '12:00', completedCount: 1, delayedCount: 0, detail: 'Manual Small' },
    { label: '17:00', completedCount: 1, delayedCount: 0, detail: 'Evening Medium' },
    { label: '21:00', completedCount: 0, delayedCount: 0, detail: 'Rest period' },
  ],
  '7d': [
    { label: 'Mon', completedCount: 2, delayedCount: 0, detail: '2/2 completed' },
    { label: 'Tue', completedCount: 2, delayedCount: 0, detail: '2/2 completed' },
    { label: 'Wed', completedCount: 3, delayedCount: 0, detail: '2 sched + 1 manual' },
    { label: 'Thu', completedCount: 2, delayedCount: 0, detail: '2/2 completed' },
    { label: 'Fri', completedCount: 1, delayedCount: 1, detail: '1 delayed by interlock' },
    { label: 'Sat', completedCount: 2, delayedCount: 0, detail: '2/2 completed' },
    { label: 'Sun', completedCount: 2, delayedCount: 0, detail: '2/2 completed' },
  ],
  '30d': [
    { label: 'W1', completedCount: 14, delayedCount: 0, detail: '14 cycles simulated' },
    { label: 'W2', completedCount: 15, delayedCount: 0, detail: '15 cycles simulated' },
    { label: 'W3', completedCount: 12, delayedCount: 2, detail: '2 delayed by interlock' },
    { label: 'W4', completedCount: 14, delayedCount: 1, detail: '1 delayed by interlock' },
    { label: 'Now', completedCount: 5, delayedCount: 0, detail: 'Current week' },
  ],
};
