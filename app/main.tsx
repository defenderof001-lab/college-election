import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { theme, spacing, fontSize, fontWeight, radius } from '@/lib/theme';
import { ShieldCheck, Vote, Lock, MapPin, Info, Clock, X, Hash } from 'lucide-react-native';
import type { ElectionStatus } from '@/lib/types';

const STATUS_LABELS: Record<ElectionStatus, string> = {
  not_started: 'Not Started',
  running: 'In Progress',
  paused: 'Paused',
  ended: 'Completed',
};

const STATUS_COLORS: Record<ElectionStatus, string> = {
  not_started: theme.textSecondary,
  running: theme.success,
  paused: theme.warning,
  ended: theme.primary,
};

export default function MainScreen() {
  const router = useRouter();
  const { settings, parties, candidates, stats, verifyAdminPin } = useApp();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pin13, setPin13] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!settings) return null;

  const status = settings.electionStatus;
  const canVote = status === 'running' && parties.length > 0 && candidates.length > 0;

  const handleStartVoting = () => {
    if (!canVote) return;
    setPin13('');
    setError(null);
    setShowAuthModal(true);
  };

  const verifyAndNavigate = async () => {
    setBusy(true);
    setError(null);
    try {
      const ok = await verifyAdminPin(pin13);
      if (ok) {
        setShowAuthModal(false);
        router.push('/voting');
      } else {
        setError('Incorrect PIN. Access denied.');
      }
    } catch {
      setError('Could not verify PIN.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.logoCircle}>
          <ShieldCheck size={64} color={theme.primary} strokeWidth={2} />
        </View>

        <Text style={styles.collegeName}>{settings.collegeName}</Text>
        <Text style={styles.electionName}>{settings.electionName}</Text>

        <View style={[styles.statusBadge, { borderColor: STATUS_COLORS[status] }]}>
          <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[status] }]} />
          <Text style={[styles.statusText, { color: STATUS_COLORS[status] }]}>
            {STATUS_LABELS[status]}
          </Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <MapPin size={18} color={theme.primary} strokeWidth={2} />
            <Text style={styles.infoLabel}>Building</Text>
            <Text style={styles.infoValue}>{settings.buildingName}</Text>
          </View>
          <View style={styles.infoRow}>
            <Clock size={18} color={theme.primary} strokeWidth={2} />
            <Text style={styles.infoLabel}>Device ID</Text>
            <Text style={styles.infoValue}>{settings.deviceId}</Text>
          </View>
          <View style={styles.infoRow}>
            <Vote size={18} color={theme.primary} strokeWidth={2} />
            <Text style={styles.infoLabel}>Cabinets</Text>
            <Text style={styles.infoValue}>{parties.length} registered</Text>
          </View>
        </View>

        <View style={styles.instructionsCard}>
          <View style={styles.instructionsHeader}>
            <Info size={20} color={theme.primary} strokeWidth={2} />
            <Text style={styles.instructionsTitle}>Election Instructions</Text>
          </View>
          <Text style={styles.instructionsText}>{settings.electionInstructions}</Text>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.voteButton, !canVote && styles.voteButtonDisabled]}
          onPress={handleStartVoting}
          disabled={!canVote}
        >
          <Vote size={22} color={theme.white} strokeWidth={2} />
          <Text style={styles.voteText}>Start Voting</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.adminButton}
          onPress={() => router.push('/admin-login')}
        >
          <Lock size={22} color={theme.primary} strokeWidth={2} />
          <Text style={styles.adminText}>Admin Login</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.totalVotesBadge}>
        <Text style={styles.totalVotesLabel}>Total Voted</Text>
        <Text style={styles.totalVotesValue}>{stats.totalVotes}</Text>
      </View>

      <Modal visible={showAuthModal} transparent animationType="fade" onRequestClose={() => setShowAuthModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Admin Verification Required</Text>
              <TouchableOpacity onPress={() => setShowAuthModal(false)}>
                <X size={22} color={theme.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalIconCircle}>
              <Hash size={36} color={theme.primary} strokeWidth={2} />
            </View>
            <Text style={styles.modalHelper}>
              Enter the 13-digit admin PIN to start voting.
            </Text>
            <TextInput
              style={styles.modalInput}
              value={pin13}
              onChangeText={(v) => setPin13(v.replace(/[^0-9]/g, '').slice(0, 13))}
              placeholder="13-digit PIN"
              placeholderTextColor={theme.textTertiary}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={13}
            />
            {error && <Text style={styles.errorText}>{error}</Text>}
            <TouchableOpacity
              style={[styles.modalAction, pin13.length !== 13 && styles.modalActionDisabled]}
              onPress={verifyAndNavigate}
              disabled={pin13.length !== 13 || busy}
            >
              {busy ? <ActivityIndicator color={theme.white} /> : (
                <Text style={styles.modalActionText}>Verify & Start</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    padding: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: 160,
  },
  logoCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: theme.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
    borderWidth: 2,
    borderColor: theme.primary,
  },
  collegeName: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  electionName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.medium,
    color: theme.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    borderWidth: 1.5,
    marginBottom: spacing.xl,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  infoCard: {
    width: '100%',
    backgroundColor: theme.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoLabel: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
    fontWeight: fontWeight.medium,
  },
  infoValue: {
    fontSize: fontSize.sm,
    color: theme.textPrimary,
    fontWeight: fontWeight.semibold,
    marginLeft: 'auto',
  },
  instructionsCard: {
    width: '100%',
    backgroundColor: theme.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  instructionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  instructionsTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: theme.textPrimary,
  },
  instructionsText: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
    lineHeight: 22,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: theme.white,
    borderTopWidth: 1,
    borderTopColor: theme.border,
  },
  voteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: theme.primary,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
  },
  voteButtonDisabled: {
    backgroundColor: theme.textTertiary,
  },
  voteText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.white,
  },
  adminButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: theme.surface,
    borderWidth: 2,
    borderColor: theme.primary,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
  },
  adminText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.primary,
  },
  totalVotesBadge: {
    position: 'absolute',
    bottom: 90,
    right: spacing.lg,
    backgroundColor: theme.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.border,
  },
  totalVotesLabel: {
    fontSize: fontSize.xs,
    color: theme.textSecondary,
    fontWeight: fontWeight.medium,
  },
  totalVotesValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: theme.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: theme.white,
    borderRadius: radius.xl,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
    flex: 1,
  },
  modalIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: theme.primary,
  },
  modalHelper: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  modalInput: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: theme.border,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: theme.textPrimary,
    backgroundColor: theme.surface,
    marginBottom: spacing.md,
    textAlign: 'center',
    letterSpacing: 3,
  },
  errorText: {
    fontSize: fontSize.sm,
    color: theme.error,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.sm,
  },
  modalAction: {
    width: '100%',
    backgroundColor: theme.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  modalActionDisabled: {
    backgroundColor: theme.textTertiary,
  },
  modalActionText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.white,
  },
});
