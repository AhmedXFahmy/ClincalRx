/**
 * GuidelineSelector.tsx
 * Single Responsibility: renders guideline title and alternative selectors as a minimal bullet line.
 * Interface Segregation: receives current title, options, onSelect callback, and loading state.
 */
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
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

export function GuidelineSelector({
  currentTitle,
  options,
  onSelect,
  loading,
}: GuidelineSelectorProps) {
  return (
    <View style={styles.container}>
      {/* Active Guideline Bullet Line */}
      <View style={styles.bulletRow}>
        <View style={styles.bullet} />
        <View style={styles.textWrap}>
          <Text style={styles.activeText}>
            <Text style={styles.labelText}>Active Protocol: </Text>
            {currentTitle}
          </Text>
        </View>
        {loading && (
          <ActivityIndicator size="small" color={Theme.colors.forest} style={styles.loader} />
        )}
      </View>

      {/* Alternative Guidelines as minimal action chips */}
      {options.length > 0 && (
        <View style={styles.alternativesBox}>
          <Text style={styles.alternativesLabel}>Switch to: </Text>
          <View style={styles.chipsContainer}>
            {options.map((opt) => (
              <Pressable
                key={opt.id}
                onPress={() => onSelect(opt.id)}
                style={({ pressed }) => [
                  styles.linkBtn,
                  pressed && styles.linkBtnPressed,
                ]}
              >
                <Feather name="refresh-cw" size={10} color={Theme.colors.forest} />
                <Text style={styles.linkText} numberOfLines={1}>
                  {opt.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 8,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    borderColor: 'rgba(30, 140, 110, 0.25)', // delicate green border
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(30, 140, 110, 0.03)', // extremely light soft green background
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Theme.colors.forest,
    marginRight: 8,
  },
  textWrap: {
    flex: 1,
  },
  activeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.text.main,
    lineHeight: 18,
    fontFamily: Theme.fonts.heading,
  },
  labelText: {
    fontWeight: '500',
    color: Theme.colors.forest,
    fontFamily: Theme.fonts.main,
  },
  loader: {
    marginLeft: 8,
  },
  alternativesBox: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    paddingLeft: 14,
    gap: 6,
  },
  alternativesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Theme.colors.forestSoft,
    borderColor: 'rgba(30, 140, 110, 0.15)',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    maxWidth: 260,
  },
  linkBtnPressed: {
    backgroundColor: Theme.colors.mint,
    borderColor: Theme.colors.forest,
  },
  linkText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.forest,
    fontFamily: Theme.fonts.main,
  },
});
