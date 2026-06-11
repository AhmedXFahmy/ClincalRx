/**
 * ToggleButton.tsx
 * Single Responsibility: renders a Yes/No toggle button pair only.
 * Open/Closed: extend via props (activeColor, size) without modifying this file.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@/shared/theme';

interface ToggleButtonProps {
  value: boolean;
  onChange: (val: boolean) => void;
  label?: string;
  yesLabel?: string;
  noLabel?: string;
  activeColor?: string;
}

export function ToggleButton({
  value,
  onChange,
  label,
  yesLabel = 'Yes',
  noLabel = 'No',
  activeColor = Theme.colors.primary,
}: ToggleButtonProps) {
  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row}>
        <Pressable
          onPress={() => onChange(false)}
          style={[styles.btn, !value && { backgroundColor: activeColor, borderColor: activeColor }]}
        >
          <Text style={[styles.btnText, !value && styles.btnTextActive]}>{noLabel}</Text>
        </Pressable>
        <Pressable
          onPress={() => onChange(true)}
          style={[styles.btn, value && { backgroundColor: activeColor, borderColor: activeColor }]}
        >
          <Text style={[styles.btnText, value && styles.btnTextActive]}>{yesLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.text.secondary,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  btn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: Theme.colors.border,
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.text.muted,
  },
  btnTextActive: {
    color: Theme.colors.text.onPrimary,
  },
});
