/**
 * SafetyAlert.tsx
 * Single Responsibility: renders one safety alert only.
 * Open/Closed: new alert types added via 'type' prop — no file modification needed.
 * Interface Segregation: only receives what it needs (type + message).
 */
import { StyleSheet, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Theme } from '@/shared/theme';

export type SafetyAlertType = 'renal' | 'hepatic' | 'allergy' | 'crossReactivity' | 'pregnancy' | 'info';

interface SafetyAlertProps {
  type: SafetyAlertType;
  message: string | string[];
}

const ALERT_CONFIG: Record<SafetyAlertType, { icon: string; color: string; bg: string; border: string; prefix: string }> = {
  renal:           { icon: 'activity',       color: Theme.colors.warningDark, bg: Theme.colors.warningLight, border: Theme.colors.warning, prefix: 'Renal:' },
  hepatic:         { icon: 'alert-circle',   color: Theme.colors.errorDark, bg: Theme.colors.errorLight, border: Theme.colors.error, prefix: 'Hepatic:' },
  allergy:         { icon: 'alert-triangle', color: '#7C3AED', bg: '#F5F3FF', border: '#C4B5FD', prefix: 'Allergy:' },
  crossReactivity: { icon: 'alert-triangle', color: Theme.colors.errorDark, bg: Theme.colors.errorLight, border: Theme.colors.error, prefix: 'Cross-reactivity:' },
  pregnancy:       { icon: 'heart',          color: '#BE185D', bg: '#FDF2F8', border: '#F9A8D4', prefix: 'Pregnancy:' },
  info:            { icon: 'info',           color: Theme.colors.primary, bg: Theme.colors.primaryLight, border: Theme.colors.primary, prefix: '' },
};

export function SafetyAlert({ type, message }: SafetyAlertProps) {
  const cfg = ALERT_CONFIG[type];
  const text = Array.isArray(message) ? message.join(', ') : message;
  if (!text) return null;

  return (
    <View style={[styles.box, { backgroundColor: cfg.bg }]}>
      <Feather name={cfg.icon as any} size={14} color={cfg.color} style={styles.icon} />
      <Text style={[styles.text, { color: cfg.color }]}>
        {cfg.prefix ? <Text style={styles.prefix}>{cfg.prefix} </Text> : null}
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 6,
  },
  icon: {
    marginTop: 2,
  },
  text: {
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
    fontWeight: '500',
  },
  prefix: {
    fontWeight: '700',
  },
});
