/**
 * StatsCard.tsx
 * Single Responsibility: renders one dashboard stat card only.
 * Interface Segregation: receives only the fields it needs.
 */
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Feather from '@expo/vector-icons/Feather';
import { Theme } from '@/shared/theme';

interface StatsCardProps {
  icon: string;
  label: string;
  value: string | number;
  sub?: string;
  gradientColors?: [string, string];
}

export function StatsCard({ icon, label, value, sub, gradientColors = Theme.colors.primaryGradient }: StatsCardProps) {
  return (
    <LinearGradient colors={gradientColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <View style={styles.iconBox}>
        <Feather name={icon as any} size={20} color="#FFFFFF" />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      {sub ? <Text style={styles.sub}>{sub}</Text> : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 20, flex: 1, gap: 8, minWidth: 140 },
  iconBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: 32, fontWeight: '800', color: '#FFFFFF' },
  label: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.85)' },
  sub: { fontSize: 11, color: 'rgba(255,255,255,0.6)' },
});
