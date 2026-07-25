import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { theme, spacing, fontSize, fontWeight, radius } from '@/lib/theme';
import { ChevronLeft, FileClock } from 'lucide-react-native';

export default function AuditLogsScreen() {
  const router = useRouter();
  const { auditLogs } = useApp();

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleString();
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/admin-dashboard')}>
          <ChevronLeft size={24} color={theme.textSecondary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Audit Logs</Text>
        <View style={{ width: 48 }} />
      </View>

      {auditLogs.length === 0 ? (
        <View style={styles.empty}>
          <FileClock size={48} color={theme.textTertiary} strokeWidth={1.5} />
          <Text style={styles.emptyText}>No audit logs recorded yet.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {auditLogs.map((log) => (
            <View key={log.id} style={styles.logItem}>
              <View style={styles.logDot} />
              <View style={styles.logContent}>
                <Text style={styles.logAction}>{log.action}</Text>
                <Text style={styles.logDetail}>{log.detail}</Text>
                <Text style={styles.logTime}>{formatTime(log.timestamp)}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyText: {
    fontSize: fontSize.md,
    color: theme.textSecondary,
  },
  list: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  logItem: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  logDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.primary,
    marginTop: 4,
  },
  logContent: {
    flex: 1,
    backgroundColor: theme.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  logAction: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: theme.primary,
    marginBottom: spacing.xs,
  },
  logDetail: {
    fontSize: fontSize.sm,
    color: theme.textPrimary,
    marginBottom: spacing.xs,
  },
  logTime: {
    fontSize: fontSize.xs,
    color: theme.textTertiary,
  },
});
