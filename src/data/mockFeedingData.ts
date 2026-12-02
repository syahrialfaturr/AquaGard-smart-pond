import { FeedingHistoryItem, FeedingSchedule } from '@/types/feeding';

export const INITIAL_FEEDING_SCHEDULES: FeedingSchedule[] = [
  {
    id: 'sched-morning',
    time24: '07:00',
    timeLabel: '07:00 AM',
    portion: 'Medium',
    active: true,
    label: 'Morning Ration',
  },
  {
    id: 'sched-evening',
    time24: '17:00',
    timeLabel: '05:00 PM',
    portion: 'Medium',
    active: true,
    label: 'Evening Ration',
  },
];

export const INITIAL_FEEDING_HISTORY: FeedingHistoryItem[] = [
  {
    id: 'hist-1',
    executedAt: 'Today, 07:00 AM',
    type: 'Scheduled',
    portion: 'Medium',
    status: 'Simulated',
    note: 'Interlock passed (28.1 °C, 246 ppm, 14 NTU). Simulated cycle logged.',
  },
  {
    id: 'hist-2',
    executedAt: 'Yesterday, 05:00 PM',
    type: 'Scheduled',
    portion: 'Medium',
    status: 'Simulated',
    note: 'Interlock passed (28.7 °C, 252 ppm, 15 NTU). Simulated cycle logged.',
  },
  {
    id: 'hist-3',
    executedAt: 'Yesterday, 12:15 PM',
    type: 'Manual',
    portion: 'Small',
    status: 'Simulated',
    note: 'Operator-initiated manual simulation confirmed.',
  },
  {
    id: 'hist-4',
    executedAt: '2 days ago, 05:00 PM',
    type: 'Interlock Check',
    portion: 'Medium',
    status: 'Delayed (Interlock)',
    note: 'Simulated threshold breach: Turbidity exceeded 25 NTU limit.',
  },
  {
    id: 'hist-5',
    executedAt: '2 days ago, 07:00 AM',
    type: 'Scheduled',
    portion: 'Medium',
    status: 'Simulated',
    note: 'Interlock passed (27.9 °C, 240 ppm, 13 NTU). Simulated cycle logged.',
  },
];
