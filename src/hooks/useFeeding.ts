import { useAquaGuardContext } from '@/context/AquaGuardContext';

export function useFeeding() {
  const {
    interlockEnabled,
    setInterlockEnabled,
    interlockStatus,
    schedules,
    nextSchedule,
    history,
    addSchedule,
    updateSchedule,
    toggleScheduleActive,
    deleteSchedule,
    executeSimulatedManualFeed,
    runDueScheduleInterlockSimulation,
  } = useAquaGuardContext();

  const lastFeeding = history[0] ?? null;

  return {
    interlockEnabled,
    setInterlockEnabled,
    interlockStatus,
    schedules,
    nextSchedule,
    lastFeeding,
    history,
    addSchedule,
    updateSchedule,
    toggleScheduleActive,
    deleteSchedule,
    executeSimulatedManualFeed,
    runDueScheduleInterlockSimulation,
  };
}
