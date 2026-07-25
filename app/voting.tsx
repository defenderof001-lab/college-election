import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  Modal,
  TextInput,
  ScrollView,
  Image,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { theme, spacing, fontSize, fontWeight, radius } from '@/lib/theme';
import { CheckCircle2, X, User, Lock, Hash } from 'lucide-react-native';
import type { Party } from '@/lib/types';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const isTablet = SCREEN_WIDTH >= 768;

function playBeep() {
  // Web: use WebAudio to play a sustained beep for 5 seconds and fade out
  if (Platform.OS === 'web') {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.value = 880;
      const now = ctx.currentTime;
      const DURATION = 4.0; // seconds
      const START_VOLUME = 0.6; // linear gain (0.0 - 1.0)
      gain.gain.setValueAtTime(START_VOLUME, now);
      // Fade out smoothly to near-silence over the duration
      gain.gain.linearRampToValueAtTime(0.0001, now + DURATION);
      oscillator.start(now);
      oscillator.stop(now + DURATION);
    } catch {
      // Audio not available in this environment — ignore silently.
    }
    return;
  }

  // Native platforms: try a best-effort non-blocking fallback using expo-av if available.
  // This is a safe no-op when the dependency isn't installed; it avoids throwing errors
  // so voting flow is not interrupted on mobile builds.
  (async () => {
    try {
      // dynamic import — avoids hard dependency at build time
      const { Audio } = await import('expo-av');
      // If you want a native beep, add a short audio asset (e.g. assets/sounds/beep.mp3)
      // and use Audio.Sound to load/play it for ~5s. For now we keep this minimal
      // to avoid adding/packaging an asset here.
      // Example (if an asset exists):
      // const sound = new Audio.Sound();
      // await sound.loadAsync(require('../assets/sounds/beep.mp3'));
      // await sound.setStatusAsync({ volume: 0.6, shouldPlay: true });
      // // let it play; unload after 6s
      // setTimeout(() => sound.unloadAsync().catch(() => {}), 6000);
    } catch {
      // expo-av not available or load failed — swallow error
    }
  })();
}

export default function VotingScreen() {
  const router = useRouter();
  const { parties, candidates, castVote, stats, verifyAdminPin } = useApp();
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pin13, setPin13] = useState('');
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [flashOpacity] = useState(new Animated.Value(0));
  const [cardOpacity] = useState(new Animated.Value(1));
  const [cardScale] = useState(new Animated.Value(1));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const resetForNextVoter = useCallback(() => {
    setShowSuccess(false);
    setSelectedParty(null);
    cardOpacity.setValue(1);
    cardScale.setValue(1);
    flashOpacity.setValue(0);
  }, [cardOpacity, cardScale, flashOpacity]);

  const handleSelect = async (party: Party) => {
    if (showSuccess) return;
    const candidate = candidates.find((c) => c.partyId === party.id);
    try {
      await castVote(party.id, candidate?.id ?? '');
    } catch {
      return;
    }

    playBeep();
    setSelectedParty(party);
    setShowSuccess(true);

    Animated.parallel([
      Animated.timing(cardOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(cardScale, {
        toValue: 0.8,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      Animated.sequence([
        Animated.timing(flashOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(flashOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }, 300);

    timerRef.current = setTimeout(() => {
      resetForNextVoter();
    }, 2500);
  };

  const handleBackPress = () => {
    if (showSuccess) return;
    setPin13('');
    setAuthError(null);
    setShowAuthModal(true);
  };

  const verifyAndExit = async () => {
    setBusy(true);
    setAuthError(null);
    try {
      const ok = await verifyAdminPin(pin13);
      if (ok) {
        setShowAuthModal(false);
        router.replace('/main');
      } else {
        setAuthError('Incorrect PIN. Access denied.');
      }
    } catch {
      setAuthError('Could not verify PIN.');
    } finally {
      setBusy(false);
    }
  };

  if (showSuccess && selectedParty) {
    return (
      <View style={styles.container}>
        <Animated.View
          style={[
            styles.flashOverlay,
            {
              opacity: flashOpacity.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 0.6],
              }),
              backgroundColor: theme.successLight,
            },
          ]}
        />
        <View style={styles.successContainer}>
          <View style={styles.successCard}>
            <View style={styles.successIconCircle}>
              <CheckCircle2 size={64} color={theme.success} strokeWidth={2} />
            </View>
            <Text style={styles.successTitle}>Vote Cast!</Text>
            <Text style={styles.successSubtitle}>
              Your vote has been encrypted and recorded securely.
            </Text>
            <Text style={styles.successParty}>{selectedParty.name}</Text>
            <Text style={styles.successTimer}>Ready for next voter...</Text>
            <TouchableOpacity style={styles.nextVoterBtn} onPress={resetForNextVoter}>
              <Text style={styles.nextVoterText}>Next Voter</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.closeButton} onPress={handleBackPress}>
          <Lock size={20} color={theme.textSecondary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Cast Your Vote</Text>
        <View style={styles.voteCounter}>
          <Text style={styles.voteCounterLabel}>Voted</Text>
          <Text style={styles.voteCounterValue}>{stats.totalVotes}</Text>
        </View>
      </View>

      <Text style={styles.instruction}>
        Scroll through the cabinet list and tap your preferred cabinet card to cast your vote
      </Text>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator
      >
        <View style={styles.cardsContainer}>
          {parties.map((party) => {
            const candidate = candidates.find((c) => c.partyId === party.id);
            return (
              <TouchableOpacity
                key={party.id}
                style={styles.partyCard}
                activeOpacity={0.85}
                onPress={() => handleSelect(party)}
              >
                <View style={styles.cardTopRow}>
                  {party.iconUrl ? (
                    <Image source={{ uri: party.iconUrl }} style={styles.iconImage} resizeMode="cover" />
                  ) : (
                    <View style={styles.iconPlaceholder}>
                      <User size={28} color={theme.textTertiary} strokeWidth={1.5} />
                    </View>
                  )}
                  <View style={styles.cardInfo}>
                    <Text style={styles.candidateName}>{candidate?.name ?? 'No Candidate'}</Text>
                    <Text style={styles.partyName}>{party.name}</Text>
                  </View>
                </View>
                <View style={styles.tapHint}>
                  <Text style={styles.tapHintText}>Tap to vote</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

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
              Enter the 13-digit admin PIN to exit voting.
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
            {authError && <Text style={styles.errorText}>{authError}</Text>}
            <TouchableOpacity
              style={[styles.modalAction, pin13.length !== 13 && styles.modalActionDisabled]}
              onPress={verifyAndExit}
              disabled={pin13.length !== 13 || busy}
            >
              {busy ? <ActivityIndicator color={theme.white} /> : (
                <Text style={styles.modalActionText}>Verify & Exit</Text>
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  closeButton: {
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
  voteCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: theme.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  voteCounterLabel: {
    fontSize: fontSize.xs,
    color: theme.textSecondary,
    fontWeight: fontWeight.medium,
  },
  voteCounterValue: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.primary,
  },
  instruction: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  cardsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  partyCard: {
    width: isTablet ? '48%' : '100%',
    backgroundColor: theme.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: theme.border,
    shadowColor: theme.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  iconPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardInfo: {
    flex: 1,
  },
  candidateName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: theme.textPrimary,
    marginBottom: spacing.xs,
  },
  partyName: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
  },
  tapHint: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: theme.surface,
    alignItems: 'center',
  },
  tapHintText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: theme.primary,
  },
  flashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  successCard: {
    backgroundColor: theme.white,
    borderRadius: radius.xl,
    padding: spacing.xxl,
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
    shadowColor: theme.shadowStrong,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 8,
  },
  successIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  successTitle: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: theme.success,
    marginBottom: spacing.sm,
  },
  successSubtitle: {
    fontSize: fontSize.md,
    color: theme.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 24,
  },
  successParty: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: theme.primary,
    marginBottom: spacing.xl,
  },
  successTimer: {
    fontSize: fontSize.sm,
    color: theme.textTertiary,
    marginBottom: spacing.lg,
  },
  nextVoterBtn: {
    backgroundColor: theme.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    width: '100%',
    alignItems: 'center',
  },
  nextVoterText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.white,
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
