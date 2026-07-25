import { View, Text, StyleSheet } from 'react-native';
import { theme, spacing, fontSize, fontWeight, radius } from '@/lib/theme';
import { useApp } from '@/lib/AppContext';
import { Vote } from 'lucide-react-native';

export function OverviewSection() {
  const { stats, settings } = useApp();

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Election Overview</Text>

      <View style={styles.statGrid}>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#E3F2FD' }]}>
            <Vote size={24} color={theme.primary} strokeWidth={2} />
          </View>
          <Text style={styles.statValue}>{stats.totalVotes}</Text>
          <Text style={styles.statLabel}>Total Votes</Text>
        </View>
      </View>

      <Text style={styles.subTitle}>Cabinet-Wise Results</Text>
      {stats.partyVotes.length === 0 ? (
        <Text style={styles.emptyText}>No cabinets registered yet.</Text>
      ) : (
        stats.partyVotes.map((pv) => {
          const maxCount = Math.max(...stats.partyVotes.map((p) => p.count), 1);
          const barWidth = (pv.count / maxCount) * 100;
          return (
            <View key={pv.partyId} style={styles.partyRow}>
              <Text style={styles.partyRowName}>{pv.partyName}</Text>
              <View style={styles.partyBar}>
                <View style={[styles.partyBarFill, { width: `${barWidth}%` }]} />
              </View>
              <Text style={styles.partyCount}>{pv.count}</Text>
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
    marginBottom: spacing.lg,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  statCard: {
    width: '47%',
    backgroundColor: theme.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  statValue: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
  },
  statLabel: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
  },
  subTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: theme.textPrimary,
    marginBottom: spacing.md,
  },
  partyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  partyRowName: {
    width: 100,
    fontSize: fontSize.sm,
    color: theme.textPrimary,
    fontWeight: fontWeight.medium,
  },
  partyBar: {
    flex: 1,
    height: 24,
    backgroundColor: theme.border,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  partyBarFill: {
    height: '100%',
    backgroundColor: theme.primaryLight,
    borderRadius: radius.sm,
  },
  partyCount: {
    width: 40,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
    textAlign: 'right',
  },
  emptyText: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
});
