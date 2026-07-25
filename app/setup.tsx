import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { theme, spacing, fontSize, fontWeight, radius } from '@/lib/theme';
import { hashSecret } from '@/lib/security';
import { saveAdmin, initializeSettings, addAuditLog } from '@/lib/storage';
import {
  ShieldCheck,
  School,
  Vote,
  User,
  Lock,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Building2,
  FileText,
} from 'lucide-react-native';

const TOTAL_STEPS = 8;

export default function SetupScreen() {
  const router = useRouter();
  const { refresh } = useApp();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [collegeName, setCollegeName] = useState('');
  const [electionName, setElectionName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [instructions, setInstructions] = useState('');
  const [pin13, setPin13] = useState('');
  const [pin13Confirm, setPin13Confirm] = useState('');
  const [pin, setPin] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [masterPassword, setMasterPassword] = useState('');
  const [masterConfirm, setMasterConfirm] = useState('');

  const canProceed = () => {
    switch (step) {
      case 0: return collegeName.trim().length > 2;
      case 1: return electionName.trim().length > 2;
      case 2: return adminName.trim().length > 2;
      case 3: return buildingName.trim().length > 1;
      case 4: return instructions.trim().length > 5;
      case 5: return pin13.length === 13 && pin13Confirm.length === 13 && pin13 === pin13Confirm;
      case 6: return pin.length === 6 && pinConfirm.length === 6 && pin === pinConfirm;
      case 7: return masterPassword.length === 11 && masterConfirm.length === 11 && masterPassword === masterConfirm;
      default: return true;
    }
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const pinHash = await hashSecret(pin);
      const pin13Hash = await hashSecret(pin13);
      const masterHash = await hashSecret(masterPassword);
      await saveAdmin({
        name: adminName,
        pinHash,
        pin13Hash,
        masterPasswordHash: masterHash,
        biometricEnabled: false,
        createdAt: Date.now(),
      });
      await initializeSettings(
        collegeName.trim(),
        electionName.trim(),
        buildingName.trim(),
        instructions.trim()
      );
      await addAuditLog('ADMIN_CREATE', `Admin account created for ${adminName}`);
      await refresh();
      router.replace('/');
    } catch (e) {
      Alert.alert('Setup Failed', 'Could not complete setup. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    if (!canProceed()) return;
    if (step < TOTAL_STEPS - 1) setStep(step + 1);
    else handleFinish();
  };

  const back = () => {
    if (step > 0) setStep(step - 1);
  };

  const stepIcons = [School, Vote, User, Building2, FileText, Lock, Lock, CheckCircle2];
  const StepIcon = stepIcons[step];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <StepIcon size={32} color={theme.primary} strokeWidth={2} />
          </View>
          <Text style={styles.stepCounter}>Step {step + 1} of {TOTAL_STEPS}</Text>
        </View>

        <View style={styles.progressBar}>
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <View
              key={i}
              style={[styles.progressDot, i <= step && styles.progressDotActive]}
            />
          ))}
        </View>

        <View style={styles.card}>
          {step === 0 && (
            <>
              <Text style={styles.label}>College Name</Text>
              <Text style={styles.helper}>Enter the full name of your college or institution.</Text>
              <TextInput
                style={styles.input}
                value={collegeName}
                onChangeText={setCollegeName}
                placeholder="e.g. National Institute of Technology"
                placeholderTextColor={theme.textTertiary}
              />
            </>
          )}

          {step === 1 && (
            <>
              <Text style={styles.label}>Election Name</Text>
              <Text style={styles.helper}>Give this election a title (e.g. Student Council 2026).</Text>
              <TextInput
                style={styles.input}
                value={electionName}
                onChangeText={setElectionName}
                placeholder="e.g. Student Council Election 2026"
                placeholderTextColor={theme.textTertiary}
              />
            </>
          )}

          {step === 2 && (
            <>
              <Text style={styles.label}>Admin Name</Text>
              <Text style={styles.helper}>The person who will manage this election.</Text>
              <TextInput
                style={styles.input}
                value={adminName}
                onChangeText={setAdminName}
                placeholder="e.g. Dr. Rajesh Kumar"
                placeholderTextColor={theme.textTertiary}
              />
            </>
          )}

          {step === 3 && (
            <>
              <Text style={styles.label}>Building Name</Text>
              <Text style={styles.helper}>Where is this election being conducted?</Text>
              <TextInput
                style={styles.input}
                value={buildingName}
                onChangeText={setBuildingName}
                placeholder="e.g. Main Building"
                placeholderTextColor={theme.textTertiary}
              />
            </>
          )}

          {step === 4 && (
            <>
              <Text style={styles.label}>Election Instructions</Text>
              <Text style={styles.helper}>Instructions shown to voters on the main screen.</Text>
              <TextInput
                style={[styles.input, { minHeight: 100 }]}
                value={instructions}
                onChangeText={setInstructions}
                placeholder="e.g. Select your preferred cabinet card to cast your vote."
                placeholderTextColor={theme.textTertiary}
                multiline
                textAlignVertical="top"
              />
            </>
          )}

          {step === 5 && (
            <>
              <Text style={styles.label}>Level 1: Create 13-Digit PIN</Text>
              <Text style={styles.helper}>This is the first authentication level. Must be exactly 13 digits.</Text>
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
              <Text style={styles.label}>Confirm 13-Digit PIN</Text>
              <TextInput
                style={styles.input}
                value={pin13Confirm}
                onChangeText={(v) => setPin13Confirm(v.replace(/[^0-9]/g, '').slice(0, 13))}
                placeholder="Re-enter PIN"
                placeholderTextColor={theme.textTertiary}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={13}
              />
              {pin13.length === 13 && pin13Confirm.length === 13 && pin13 !== pin13Confirm && (
                <Text style={styles.errorText}>PINs do not match.</Text>
              )}
            </>
          )}

          {step === 6 && (
            <>
              <Text style={styles.label}>Level 2: Create 6-Digit PIN</Text>
              <Text style={styles.helper}>This is the second authentication level. Must be exactly 6 digits.</Text>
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
              <Text style={styles.label}>Confirm PIN</Text>
              <TextInput
                style={styles.input}
                value={pinConfirm}
                onChangeText={(v) => setPinConfirm(v.replace(/[^0-9]/g, '').slice(0, 6))}
                placeholder="Re-enter PIN"
                placeholderTextColor={theme.textTertiary}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={6}
              />
              {pin.length === 6 && pinConfirm.length === 6 && pin !== pinConfirm && (
                <Text style={styles.errorText}>PINs do not match.</Text>
              )}
            </>
          )}

          {step === 7 && (
            <>
              <Text style={styles.label}>Level 3: Create 11-Character Master Password</Text>
              <Text style={styles.helper}>This is the third and highest authentication level. Must be exactly 11 characters.</Text>
              <TextInput
                style={styles.input}
                value={masterPassword}
                onChangeText={(v) => setMasterPassword(v.slice(0, 11))}
                placeholder="11-character password"
                placeholderTextColor={theme.textTertiary}
                secureTextEntry
                maxLength={11}
              />
              <Text style={styles.label}>Confirm Master Password</Text>
              <TextInput
                style={styles.input}
                value={masterConfirm}
                onChangeText={(v) => setMasterConfirm(v.slice(0, 11))}
                placeholder="Re-enter password"
                placeholderTextColor={theme.textTertiary}
                secureTextEntry
                maxLength={11}
              />
              {masterPassword.length === 11 && masterConfirm.length === 11 && masterPassword !== masterConfirm && (
                <Text style={styles.errorText}>Passwords do not match.</Text>
              )}
            </>
          )}
        </View>

        <View style={styles.nav}>
          {step > 0 && (
            <TouchableOpacity style={styles.backButton} onPress={back}>
              <ChevronLeft size={20} color={theme.textSecondary} strokeWidth={2} />
              <Text style={styles.backText}>Back</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.nextButton, !canProceed() && styles.nextButtonDisabled]}
            onPress={next}
            disabled={!canProceed() || saving}
          >
            {saving ? (
              <ActivityIndicator color={theme.white} />
            ) : (
              <>
                <Text style={styles.nextText}>
                  {step === TOTAL_STEPS - 1 ? 'Complete Setup' : 'Continue'}
                </Text>
                <ChevronRight size={20} color={theme.white} strokeWidth={2} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  scroll: {
    flexGrow: 1,
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.border,
  },
  stepCounter: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: theme.textSecondary,
  },
  progressBar: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  progressDot: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.border,
  },
  progressDotActive: {
    backgroundColor: theme.primary,
  },
  card: {
    backgroundColor: theme.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  label: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: theme.textPrimary,
    marginBottom: spacing.xs,
  },
  helper: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  input: {
    borderWidth: 1.5,
    borderColor: theme.border,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: theme.textPrimary,
    backgroundColor: theme.white,
    marginBottom: spacing.md,
  },
  errorText: {
    fontSize: fontSize.sm,
    color: theme.error,
    fontWeight: fontWeight.medium,
  },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 'auto',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  backText: {
    fontSize: fontSize.md,
    color: theme.textSecondary,
    fontWeight: fontWeight.medium,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: theme.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    marginLeft: 'auto',
  },
  nextButtonDisabled: {
    backgroundColor: theme.textTertiary,
  },
  nextText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: theme.white,
  },
});
