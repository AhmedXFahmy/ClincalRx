/**
 * GuidelineSelector.tsx
 * Single Responsibility: renders guideline switching dropdown only.
 * Interface Segregation: receives only what it needs (current, options, onSelect).
 * Open/Closed: new guideline types appear automatically from 'options' prop.
 */
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Theme } from '@/shared/theme';

interface GuidelineOption {
  id: string;
  title: string;
  organization?: string;
}

interface GuidelineSelectorProps {
  currentTitle: string;
  options: GuidelineOption[];
  onSelect: (id: string) => void;
  loading?: boolean;
}

export function GuidelineSelector({ currentTitle, options, onSelect, loading }: GuidelineSelectorProps) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={({ pressed }) => [styles.badge, pressed && styles.badgePressed, open && styles.badgeOpen]}
      >
        <Feather name="book-open" size={13} color={open ? Theme.colors.forest : Theme.colors.text.main} />
        <Text style={[styles.badgeText, open && styles.badgeTextOpen]} numberOfLines={1}>
          {loading ? 'Switching…' : currentTitle}
        </Text>
        <Feather name={open ? 'chevron-up' : 'chevron-down'} size={13} color={open ? Theme.colors.forest : Theme.colors.text.muted} />
      </Pressable>

      {open && options.length > 0 && (
        <View style={styles.dropdown}>
          <Text style={styles.dropdownLabel}>Switch Guideline</Text>
          <ScrollView style={{ maxHeight: 220 }} showsVerticalScrollIndicator={false}>
            {options.map((opt) => (
              <Pressable
                key={opt.id}
                onPress={() => { onSelect(opt.id); setOpen(false); }}
                style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
              >
                <View style={styles.optionDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionTitle} numberOfLines={2}>{opt.title}</Text>
                  {opt.organization ? (
                    <Text style={styles.optionOrg}>{opt.organization}</Text>
                  ) : null}
                </View>
                <Feather name="arrow-right" size={14} color={Theme.colors.text.light} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'relative', zIndex: 20 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: Theme.colors.background,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignSelf: 'flex-start',
  },
  badgeOpen: {
    backgroundColor: Theme.colors.forestSoft,
    borderColor: Theme.colors.forest,
  },
  badgePressed: { opacity: 0.85 },
  badgeText: { fontSize: 13, fontWeight: '700', color: Theme.colors.text.main, maxWidth: 220 },
  badgeTextOpen: { color: Theme.colors.forest },
  dropdown: {
    position: 'absolute',
    top: 42,
    right: 0,
    width: 320,
    backgroundColor: Theme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
  },
  dropdownLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.text.muted,
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    textTransform: 'uppercase',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.borderLight,
  },
  optionPressed: { backgroundColor: Theme.colors.background },
  optionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Theme.colors.forest,
  },
  optionTitle: { fontSize: 14, fontWeight: '600', color: Theme.colors.text.main },
  optionOrg: { fontSize: 12, color: Theme.colors.text.muted, marginTop: 2 },
});
