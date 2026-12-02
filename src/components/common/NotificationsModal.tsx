import { Bell, CheckCheck, ShieldAlert, X } from 'lucide-react-native';
import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Palette } from '@/constants/colors';
import { CardShadow, FontFamily, Radii, Spacing } from '@/constants/theme';
import { PondAlert } from '@/types/sensor';

interface NotificationsModalProps {
  visible: boolean;
  alerts: PondAlert[];
  onClose: () => void;
  onMarkAllRead: () => void;
}

export function NotificationsModal({
  visible,
  alerts,
  onClose,
  onMarkAllRead,
}: NotificationsModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.iconCircle}>
                <Bell size={18} color={Palette.primaryNavy} strokeWidth={2.1} />
              </View>
              <View>
                <Text style={styles.title}>Pond Notifications</Text>
                <Text style={styles.subtitle}>
                  Simulated telemetry & Safety Interlock events
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              hitSlop={10}>
              <X size={20} color={Palette.secondaryText} />
            </Pressable>
          </View>

          <View style={styles.actionsBar}>
            <Text style={styles.countText}>{alerts.length} recent events</Text>
            <Pressable onPress={onMarkAllRead} style={styles.markReadBtn}>
              <CheckCheck size={15} color={Palette.secondaryBlue} />
              <Text style={styles.markReadText}>Mark all read</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}>
            {alerts.length === 0 ? (
              <View style={styles.emptyBox}>
                <ShieldAlert size={28} color={Palette.mutedText} />
                <Text style={styles.emptyTitle}>No Notifications</Text>
                <Text style={styles.emptyDesc}>
                  Water quality alerts and feeding interlock logs will appear here.
                </Text>
              </View>
            ) : (
              alerts.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.alertCard,
                    !item.read && styles.alertCardUnread,
                  ]}>
                  <View style={styles.alertTop}>
                    <StatusBadge
                      label={item.severity}
                      variant={item.severity}
                      compact
                      showDot
                    />
                    <Text style={styles.timestamp}>{item.timestamp}</Text>
                  </View>
                  <Text style={styles.alertTitle}>{item.title}</Text>
                  <Text style={styles.alertMessage}>{item.message}</Text>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 28, 46, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Palette.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: Spacing.lg,
    paddingTop: 10,
    paddingBottom: 28,
    maxHeight: '78%',
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: Palette.border,
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Palette.lightCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  countText: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  markReadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  markReadText: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryBlue,
  },
  list: {
    flexGrow: 0,
  },
  listContent: {
    gap: 10,
    paddingBottom: 12,
  },
  alertCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.md,
    gap: 6,
    ...CardShadow,
  },
  alertCardUnread: {
    borderColor: Palette.electricCyan,
    backgroundColor: '#FAFEFF',
  },
  alertTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timestamp: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.mutedText,
  },
  alertTitle: {
    fontSize: 14,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  alertMessage: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  emptyBox: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  emptyDesc: {
    fontSize: 13,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
    textAlign: 'center',
  },
});
