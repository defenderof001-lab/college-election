import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { theme, spacing, fontSize, fontWeight, radius } from '@/lib/theme';
import { OverviewSection } from '@/components/OverviewSection';
import { PartiesSection } from '@/components/PartiesSection';
import { ControlsSection } from '@/components/ControlsSection';
import {
  ChevronLeft,
  LayoutDashboard,
  Vote,
  Settings,
  ShieldCheck,
} from 'lucide-react-native';

type Tab = 'overview' | 'parties' | 'controls';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isTablet = SCREEN_WIDTH >= 768;

export default function AdminDashboard() {
  const router = useRouter();
  const { settings } = useApp();
  const [tab, setTab] = useState<Tab>('overview');

  const tabs: { key: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'parties', label: 'Cabinets', icon: Vote },
    { key: 'controls', label: 'Controls', icon: Settings },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/main')}>
          <ChevronLeft size={24} color={theme.textSecondary} strokeWidth={2} />
        </TouchableOpacity>
        <View style={styles.titleArea}>
          <Text style={styles.topTitle}>Admin Dashboard</Text>
          <Text style={styles.topSubtitle}>{settings?.electionName}</Text>
        </View>
        <View style={styles.shieldIcon}>
          <ShieldCheck size={24} color={theme.success} strokeWidth={2} />
        </View>
      </View>

      <View style={[styles.tabBar, isTablet && styles.tabBarTablet]}>
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, active && styles.tabActive, isTablet && styles.tabTablet]}
              onPress={() => setTab(t.key)}
            >
              <Icon size={20} color={active ? theme.primary : theme.textSecondary} strokeWidth={2} />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {tab === 'overview' && <OverviewSection />}
        {tab === 'parties' && <PartiesSection />}
        {tab === 'controls' && <ControlsSection />}
      </ScrollView>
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
  titleArea: {
    flex: 1,
    alignItems: 'center',
  },
  topTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
  },
  topSubtitle: {
    fontSize: fontSize.xs,
    color: theme.textSecondary,
  },
  shieldIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  tabBarTablet: {
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: theme.surface,
  },
  tabTablet: {
    flex: 0,
    paddingHorizontal: spacing.xl,
    minWidth: 160,
  },
  tabActive: {
    backgroundColor: '#E3F2FD',
  },
  tabText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: theme.textSecondary,
  },
  tabTextActive: {
    color: theme.primary,
    fontWeight: fontWeight.semibold,
  },
  content: {
    flex: 1,
  },
});
