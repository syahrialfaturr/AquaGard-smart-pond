import { useRouter } from 'expo-router';
import React, { useState } from 'react';

import { NotificationsModal } from '@/components/common/NotificationsModal';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { SimulatedDataBanner } from '@/components/common/SimulatedDataBanner';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { FeedingOverviewCard } from '@/components/dashboard/FeedingOverviewCard';
import { QuickActionsRow } from '@/components/dashboard/QuickActionsRow';
import { SafetyInterlockCard } from '@/components/dashboard/SafetyInterlockCard';
import { SensorOverviewSection } from '@/components/dashboard/SensorOverviewSection';
import { WaterStatusHeroCard } from '@/components/dashboard/WaterStatusHeroCard';
import { ManualFeedModal } from '@/components/feeding/ManualFeedModal';
import { useAquaGuardContext } from '@/context/AquaGuardContext';
import { useFeeding } from '@/hooks/useFeeding';
import { useWaterQuality } from '@/hooks/useWaterQuality';

export default function DashboardScreen() {
  const router = useRouter();
  const { userProfile, pondProfile, deviceConfig } = useAquaGuardContext();
  const {
    snapshot,
    readings,
    scenario,
    setScenario,
    refreshTelemetry,
    isRefreshing,
    alerts,
    unreadAlertCount,
    markAllAlertsRead,
  } = useWaterQuality('24h');
  const {
    interlockStatus,
    nextSchedule,
    lastFeeding,
    executeSimulatedManualFeed,
  } = useFeeding();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [feedModalOpen, setFeedModalOpen] = useState(false);

  return (
    <ScreenContainer refreshing={isRefreshing} onRefresh={refreshTelemetry}>
      <DashboardHeader
        userName={userProfile.name}
        pondName={pondProfile.pondName}
        esp32Status={deviceConfig.esp32Status}
        unreadCount={unreadAlertCount}
        onPressNotifications={() => setNotificationsOpen(true)}
      />

      <WaterStatusHeroCard
        snapshot={snapshot}
        isRefreshing={isRefreshing}
        onRefresh={refreshTelemetry}
      />

      <SimulatedDataBanner
        scenario={scenario}
        onChangeScenario={setScenario}
        compact
      />

      <SensorOverviewSection
        readings={readings}
        onPressSensor={(sensorKey) =>
          router.push({
            pathname: '/(tabs)/water-quality',
            params: { focus: sensorKey },
          })
        }
      />

      <QuickActionsRow
        onFeedNow={() => setFeedModalOpen(true)}
        onWaterQuality={() => router.push('/(tabs)/water-quality')}
        onFeedingSchedule={() => router.push('/(tabs)/feeding')}
      />

      <FeedingOverviewCard
        nextSchedule={nextSchedule}
        lastFeeding={lastFeeding}
        onPressManage={() => router.push('/(tabs)/feeding')}
      />

      <SafetyInterlockCard
        evaluation={interlockStatus}
        onPressConfigure={() => router.push('/(tabs)/settings')}
      />

      <NotificationsModal
        visible={notificationsOpen}
        alerts={alerts}
        onClose={() => setNotificationsOpen(false)}
        onMarkAllRead={markAllAlertsRead}
      />

      <ManualFeedModal
        visible={feedModalOpen}
        initialPortion={nextSchedule?.portion ?? 'Medium'}
        interlockStatus={interlockStatus}
        onConfirmFeed={executeSimulatedManualFeed}
        onClose={() => setFeedModalOpen(false)}
      />
    </ScreenContainer>
  );
}
