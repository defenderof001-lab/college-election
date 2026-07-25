import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { theme, spacing, fontSize, fontWeight, radius } from '@/lib/theme';
import { verifySecret } from '@/lib/security';
import { getAdmin, addAuditLog } from '@/lib/storage';
import {
  Lock,
  ChevronLeft,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Hash,
} from 'lucide-react-native';

type Level = 'pin13' | 'pin' | 'password';

export default function AdminLogin() {
  const router = useRouter();
  const { refresh } = useApp();
  const [level, setLevel] = useState<Level>('pin13');
  const [pin13, setPin13] = useState('');
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passed, setPassed] = useState<Level | null>(null);

  const handlePin13 = async () => {
    setBusy(true);
    setError(null);
    try {
      const admin = await getAdmin();
      if (!admin) {
        setError('No admin account found.');
        setBusy(false);
        return;
      }
      const ok = await verifySecret(pin13, admin.pin13Hash);
      if (ok) {
        setPassed('pin13');
        setLevel('pin');
        await addAuditLog('ADMIN_AUTH_L1', '13-digit PIN authentication passed');
      } else {
        setError('Incorrect PIN.');
      }
    } catch {
      setError('Could not verify PIN.');
    } finally {
      setBusy(false);
    }
  };

  const handlePin = async () => {
    setBusy(true);
    setError(null);
    try {
      const admin = await getAdmin();
      if (!admin) {
        setError('No admin account found.');
        setBusy(false);
        return;
      }
      const ok = await verifySecret(pin, admin.pinHash);
      if (ok) {
        setPassed('pin');
        setLevel('password');
        await addAuditLog('ADMIN_AUTH_L2', '6-digit PIN authentication passed');
      } else {
        setError('Incorrect PIN.');
      }
    } catch {
      setError('Could not verify PIN.');
    } finally {
      setBusy(false);
    }
  };

  const handlePassword = async () => {
    setBusy(true);
    setError(null);
    try {
      const admin = await getAdmin();
      if (!admin) {
        setError('No admin account found.');
        setBusy(false);
        return;
      }
      const ok = await verifySecret(password, admin.masterPasswordHash);
      if (ok) {
        await addAuditLog('ADMIN_AUTH_L3', 'Master password authentication passed');
        await refresh();
        router.replace('/admin-dashboard');
      } else {
        setError('Incorrect master password.');
      }
    } catch {
      setError('Could not verify password.');
    } finally {
      setBusy(false);
    }
  };

  const goBack = () => {
    if (level === 'pin') {
      setLevel('pin13');
      setPin('');
      setPassed(null);
    } else if (level === 'password') {
      setLevel('pin');
      setPassword('');
      setPassed('pin13');
    } else {
      router.replace('/main');
    }
    setError(null);
  };

  const levelNum = level === 'pin13' ? 1 : level === 'pin' ? 2 : 3;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={goBack}>
          <ChevronLeft size={24} color={theme.textSecondary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Admin Login</Text>
        <View style={{ width: 48 }} />
      </View>

      <View style={styles.levelsRow}>
        <View style={[styles.levelDot, passed === 'pin13' || level === 'pin13' ? styles.levelActive : styles.levelInactive]}>
          {passed === 'pin13' ? (
            <CheckCircle2 size={20} color={theme.success} strokeWidth={2} />
          ) : (
            <Text style={[styles.levelNum, level === 'pin13' ? styles.levelNumActive : null]}>1</Text>
          )}
        </View>
        <View style={[styles.levelLine, passed === 'pin13' ? styles.levelLineActive : null]} />
        <View style={[styles.levelDot, passed === 'pin' || level === 'pin' ? styles.levelActive : styles.levelInactive]}>
          {passed === 'pin' ? (
            <CheckCircle2 size={20} color={theme.success} strokeWidth={2} />
          ) : (
            <Text style={[styles.levelNum, level === 'pin' ? styles.levelNumActive : null]}>2</Text>
          )}
        </View>
        <View style={[styles.levelLine, passed === 'pin' ? styles.levelLineActive : null]} />
        <View style={[styles.levelDot, level === 'password' ? styles.levelActive : styles.levelInactive]}>
          <Text style={[styles.levelNum, level === 'password' ? styles.levelNumActive : null]}>3</Text>
        </View>
      </View>

      <View style={styles.card}>
        {level === 'pin13' && (
          <>
            <View style={styles.iconCircle}>
              <Hash size={48} color={theme.primary} strokeWidth={2} />
            </View>
            <Text style={styles.levelTitle}>Level 1: 13-Digit PIN</Text>
            <Text style={styles.levelHelper}>Enter your 13-digit PIN to continue.</Text>
            <TextInput
              style={styles.input}
              value={pin13}
              onChangeText={(v) => setPin13(v.replace(/[^0-9]/g, '').slice(0, 13))}
              placeholder="13-digit PIN"
              placeholderTextColor={theme.textTertiary}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={13}
            />
            <TouchableOpacity
              style={[styles.actionButton, pin13.length !== 13 && styles.actionButtonDisabled]}
              onPress={handlePin13}
              disabled={pin13.length !== 13 || busy}
            >
              {busy ? <ActivityIndicator color={theme.white} /> : (
                <Text style={styles.actionText}>Verify PIN</Text>
              )}
            </TouchableOpacity>
          </>
        )}

        {level === 'pin' && (
          <>
            <View style={styles.iconCircle}>
              <Lock size={48} color={theme.primary} strokeWidth={2} />
            </View>
            <Text style={styles.levelTitle}>Level 2: 6-Digit PIN</Text>
            <Text style={styles.levelHelper}>Enter your 6-digit PIN.</Text>
            <TextInput
              style={styles.input}
              value={pin}
              onChangeText={(v) => setPin(v.replace(/[^0-9]/g, '').slice(0, 6))}
              placeholder="6-digit PIN"
              placeholderTextColor={theme.textTertiary}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={6}
            />
            <TouchableOpacity
              style={[styles.actionButton, pin.length !== 6 && styles.actionButtonDisabled]}
              onPress={handlePin}
              disabled={pin.length !== 6 || busy}
            >
              {busy ? <ActivityIndicator color={theme.white} /> : (
                <Text style={styles.actionText}>Verify PIN</Text>
              )}
            </TouchableOpacity>
          </>
        )}

        {level === 'password' && (
          <>
            <View style={styles.iconCircle}>
              <ShieldCheck size={48} color={theme.primary} strokeWidth={2} />
            </View>
            <Text style={styles.levelTitle}>Level 3: Master Password</Text>
            <Text style={styles.levelHelper}>Enter your 11-character master password.</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={(v) => setPassword(v.slice(0, 11))}
              placeholder="11-character password"
              placeholderTextColor={theme.textTertiary}
              secureTextEntry
              maxLength={11}
            />
            <TouchableOpacity
              style={[styles.actionButton, password.length !== 11 && styles.actionButtonDisabled]}
              onPress={handlePassword}
              disabled={password.length !== 11 || busy}
            >
              {busy ? <ActivityIndicator color={theme.white} /> : (
                <Text style={styles.actionText}>Verify Password</Text>
              )}
            </TouchableOpacity>
          </>
        )}

        {error && (
          <View style={styles.errorRow}>
            <XCircle size={18} color={theme.error} strokeWidth={2} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </View>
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
  levelsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.xl,
  },
  levelDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  levelActive: {
    backgroundColor: theme.surface,
    borderColor: theme.primary,
  },
  levelInactive: {
    backgroundColor: theme.surface,
    borderColor: theme.border,
  },
  levelLine: {
    width: 40,
    height: 2,
    backgroundColor: theme.border,
    marginHorizontal: spacing.xs,
  },
  levelLineActive: {
    backgroundColor: theme.success,
  },
  levelNum: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.textTertiary,
  },
  levelNumActive: {
    color: theme.primary,
  },
  card: {
    margin: spacing.xl,
    backgroundColor: theme.surface,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: theme.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1.5,
    borderColor: theme.primary,
  },
  levelTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
    marginBottom: spacing.xs,
  },
  levelHelper: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  input: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: theme.border,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: theme.textPrimary,
    backgroundColor: theme.white,
    marginBottom: spacing.lg,
    textAlign: 'center',
    letterSpacing: 4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: theme.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    width: '100%',
  },
  actionButtonDisabled: {
    backgroundColor: theme.textTertiary,
  },
  actionText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.white,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  errorText: {
    fontSize: fontSize.sm,
    color: theme.error,
    fontWeight: fontWeight.medium,
  },
});
