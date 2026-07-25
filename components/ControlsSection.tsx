import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { theme, spacing, fontSize, fontWeight, radius } from '@/lib/theme';
import { getParties, getCandidates, getVotes, getAuditLogs, getSettings, getAdmin } from '@/lib/storage';
import {
  Play,
  Pause,
  Square,
  FileText,
  FileSpreadsheet,
  Download,
  Upload,
  History,
  ChevronRight,
  X,
  RotateCcw,
  KeyRound,
  Pencil,
  Hash,
} from 'lucide-react-native';
import type { ElectionStatus } from '@/lib/types';

type InfoModal = { title: string; message: string } | null;
type ConfirmModal = { title: string; message: string; onConfirm: () => void } | null;

export function ControlsSection() {
  const router = useRouter();
  const {
    settings,
    parties,
    candidates,
    setElectionStatus,
    auditLogs,
    stats,
    resetElectionData,
    changeAdminPassword,
    verifyAdminPin,
    setSettings,
  } = useApp();
  const status = settings?.electionStatus ?? 'not_started';
  const [confirmModal, setConfirmModal] = useState<ConfirmModal>(null);
  const [infoModal, setInfoModal] = useState<InfoModal>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showEditSettingsModal, setShowEditSettingsModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pin13, setPin13] = useState('');
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [editCollegeName, setEditCollegeName] = useState('');
  const [editElectionName, setEditElectionName] = useState('');
  const [editBuildingName, setEditBuildingName] = useState('');
  const [editInstructions, setEditInstructions] = useState('');
  const [editAdminName, setEditAdminName] = useState('');

  const canStart = parties.length > 0 && candidates.length > 0;

  const requestStatus = (newStatus: ElectionStatus, label: string) => {
    if (newStatus === 'running' && !canStart) {
      setInfoModal({
        title: 'Cannot Start',
        message: 'Add at least one cabinet with a candidate before starting the election.',
      });
      return;
    }
    setConfirmModal({
      title: `${label} Election`,
      message: `Are you sure you want to ${label.toLowerCase()} the election?`,
      onConfirm: async () => {
        await setElectionStatus(newStatus);
        setConfirmModal(null);
        if (newStatus === 'running') {
          router.replace('/voting');
        }
      },
    });
  };

  const buildReport = async () => {
    const [s, p, c, v, al] = await Promise.all([
      getSettings(),
      getParties(),
      getCandidates(),
      getVotes(),
      getAuditLogs(),
    ]);
    const lines: string[] = [];
    lines.push('ELECTION RESULTS REPORT');
    lines.push('========================');
    lines.push('');
    lines.push(`College: ${s?.collegeName ?? 'N/A'}`);
    lines.push(`Election: ${s?.electionName ?? 'N/A'}`);
    lines.push(`Building: ${s?.buildingName ?? 'N/A'}`);
    lines.push(`Status: ${s?.electionStatus ?? 'N/A'}`);
    lines.push(`Date: ${new Date().toLocaleString()}`);
    lines.push('');
    lines.push('VOTE COUNT BY CABINET');
    lines.push('-------------------');
    p.forEach((party) => {
      const count = v.filter((vote) => vote.partyId === party.id).length;
      const cand = c.find((c) => c.partyId === party.id);
      lines.push(`${party.name} (${cand?.name ?? 'No candidate'}): ${count} votes`);
    });
    lines.push('');
    lines.push(`Total Votes: ${v.length}`);
    lines.push('');
    lines.push('AUDIT LOG');
    lines.push('---------');
    al.slice(0, 50).forEach((log) => {
      lines.push(`[${new Date(log.timestamp).toLocaleString()}] ${log.action}: ${log.detail}`);
    });
    return lines.join('\n');
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    if (Platform.OS === 'web') {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setInfoModal({ title: 'Export Complete', message: `${filename} has been downloaded.` });
    } else {
      setInfoModal({ title: 'Export', message: 'File export is available on web.' });
    }
  };

  const handleBackup = async () => {
    const [s, p, c, v, al] = await Promise.all([
      getSettings(),
      getParties(),
      getCandidates(),
      getVotes(),
      getAuditLogs(),
    ]);
    const data = JSON.stringify({ settings: s, parties: p, candidates: c, votes: v, auditLogs: al }, null, 2);
    downloadFile(data, 'election-backup.json', 'application/json');
  };

  const handleRestore = () => {
    setInfoModal({
      title: 'Restore Database',
      message: 'Restore is not available in this demo build.',
    });
  };

  const handlePDF = async () => {
    const report = await buildReport();
    downloadFile(report, 'election-report.txt', 'text/plain');
  };

  const handleExcel = async () => {
    const [p, v] = await Promise.all([getParties(), getVotes()]);
    const rows = ['Cabinet,Votes'];
    p.forEach((party) => {
      const count = v.filter((vote) => vote.partyId === party.id).length;
      rows.push(`${party.name},${count}`);
    });
    rows.push(`Total,${v.length}`);
    downloadFile(rows.join('\n'), 'election-results.csv', 'text/csv');
  };

  const handleMerge = () => {
    setInfoModal({
      title: 'Merge Election Data',
      message:
        'Connect another device via USB or Wi-Fi. Both devices must authenticate with PIN and master password. (Demo - not available in this build)',
    });
  };

  const handleAudit = () => {
    router.push('/audit-logs');
  };

  const handleResetPress = () => {
    setShowResetModal(true);
  };

  const executeReset = async () => {
    await resetElectionData();
    setShowResetModal(false);
    setInfoModal({
      title: 'Reset Complete',
      message: 'All election data has been cleared. Admin account and settings were preserved. Backup files exported before the reset are still accessible on your device.',
    });
  };

  const handleChangePasswordPress = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError(null);
    setShowPasswordModal(true);
  };

  const executePasswordChange = async () => {
    if (oldPassword.length !== 11) {
      setPasswordError('Old password must be 11 characters.');
      return;
    }
    if (newPassword.length !== 11) {
      setPasswordError('New password must be 11 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    const ok = await changeAdminPassword(oldPassword, newPassword);
    if (!ok) {
      setPasswordError('Old password is incorrect.');
      return;
    }
    setShowPasswordModal(false);
    setInfoModal({ title: 'Password Changed', message: 'Your master password has been updated successfully.' });
  };

  const handleEditSettingsPress = () => {
    setPin13('');
    setAuthError(null);
    setShowAuthModal(true);
  };

  const verifyAndOpenEdit = async () => {
    setBusy(true);
    setAuthError(null);
    try {
      const ok = await verifyAdminPin(pin13);
      if (ok) {
        const admin = await getAdmin();
        setEditCollegeName(settings?.collegeName ?? '');
        setEditElectionName(settings?.electionName ?? '');
        setEditBuildingName(settings?.buildingName ?? '');
        setEditInstructions(settings?.electionInstructions ?? '');
        setEditAdminName(admin?.name ?? '');
        setShowAuthModal(false);
        setShowEditSettingsModal(true);
      } else {
        setAuthError('Incorrect PIN. Access denied.');
      }
    } catch {
      setAuthError('Could not verify PIN.');
    } finally {
      setBusy(false);
    }
  };

  const saveEditedSettings = async () => {
    if (!settings) return;
    await setSettings({
      ...settings,
      collegeName: editCollegeName.trim(),
      electionName: editElectionName.trim(),
      buildingName: editBuildingName.trim(),
      electionInstructions: editInstructions.trim(),
    });
    setShowEditSettingsModal(false);
    setInfoModal({ title: 'Settings Updated', message: 'Election information has been updated successfully.' });
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Election Controls</Text>

        <View style={styles.statusCard}>
          <Text style={styles.statusLabel}>Current Status</Text>
          <Text style={styles.statusValue}>{status.replace('_', ' ').toUpperCase()}</Text>
        </View>

        <View style={styles.controlGrid}>
          {status !== 'running' && (
            <TouchableOpacity
              style={[styles.controlBtn, { backgroundColor: theme.success }]}
              onPress={() => requestStatus('running', 'Start')}
            >
              <Play size={22} color={theme.white} strokeWidth={2} />
              <Text style={styles.controlText}>Start</Text>
            </TouchableOpacity>
          )}

          {status === 'running' && (
            <TouchableOpacity
              style={[styles.controlBtn, { backgroundColor: theme.warning }]}
              onPress={() => requestStatus('paused', 'Pause')}
            >
              <Pause size={22} color={theme.white} strokeWidth={2} />
              <Text style={styles.controlText}>Pause</Text>
            </TouchableOpacity>
          )}

          {status === 'paused' && (
            <TouchableOpacity
              style={[styles.controlBtn, { backgroundColor: theme.success }]}
              onPress={() => requestStatus('running', 'Resume')}
            >
              <Play size={22} color={theme.white} strokeWidth={2} />
              <Text style={styles.controlText}>Resume</Text>
            </TouchableOpacity>
          )}

          {status !== 'ended' && status !== 'not_started' && (
            <TouchableOpacity
              style={[styles.controlBtn, { backgroundColor: theme.error }]}
              onPress={() => requestStatus('ended', 'End')}
            >
              <Square size={22} color={theme.white} strokeWidth={2} />
              <Text style={styles.controlText}>End</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.subTitle}>Election Information</Text>
        <View style={styles.actionList}>
          <ActionRow icon={Pencil} label="Edit Election Info" onPress={handleEditSettingsPress} />
        </View>

        <Text style={styles.subTitle}>Data & Reports</Text>
        <View style={styles.actionList}>
          <ActionRow icon={Download} label="Backup Database" onPress={handleBackup} />
          <ActionRow icon={Upload} label="Restore Database" onPress={handleRestore} />
          <ActionRow icon={FileText} label="Generate PDF Report" onPress={handlePDF} />
          <ActionRow icon={FileSpreadsheet} label="Generate Excel Report" onPress={handleExcel} />
          <ActionRow icon={History} label="Merge Election Data" onPress={handleMerge} />
          <ActionRow icon={FileText} label={`View Audit Logs (${auditLogs.length})`} onPress={handleAudit} />
        </View>

        <Text style={styles.subTitle}>Administration</Text>
        <View style={styles.actionList}>
          <ActionRow icon={KeyRound} label="Change Admin Password" onPress={handleChangePasswordPress} />
          <ActionRow
            icon={RotateCcw}
            label="Reset Election Data"
            onPress={handleResetPress}
            danger
          />
        </View>
      </ScrollView>

      {/* Confirm Modal */}
      <Modal visible={!!confirmModal} transparent animationType="fade" onRequestClose={() => setConfirmModal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{confirmModal?.title}</Text>
            <Text style={styles.modalMessage}>{confirmModal?.message}</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setConfirmModal(null)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={() => confirmModal?.onConfirm()}>
                <Text style={styles.confirmText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Info Modal */}
      <Modal visible={!!infoModal} transparent animationType="fade" onRequestClose={() => setInfoModal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.infoHeader}>
              <Text style={styles.modalTitle}>{infoModal?.title}</Text>
              <TouchableOpacity onPress={() => setInfoModal(null)}>
                <X size={22} color={theme.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalMessage}>{infoModal?.message}</Text>
            <TouchableOpacity style={styles.okBtn} onPress={() => setInfoModal(null)}>
              <Text style={styles.okText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Reset Modal */}
      <Modal visible={showResetModal} transparent animationType="fade" onRequestClose={() => setShowResetModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reset Election Data</Text>
            <Text style={styles.modalMessage}>
              This will permanently delete all cabinets, candidates, votes, and merge history. The admin account and college settings will be preserved. This cannot be undone.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowResetModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: theme.error }]}
                onPress={executeReset}
              >
                <Text style={styles.confirmText}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={showPasswordModal} transparent animationType="fade" onRequestClose={() => setShowPasswordModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.infoHeader}>
              <Text style={styles.modalTitle}>Change Admin Password</Text>
              <TouchableOpacity onPress={() => setShowPasswordModal(false)}>
                <X size={22} color={theme.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>Current Password (11 characters)</Text>
            <TextInput
              style={styles.input}
              value={oldPassword}
              onChangeText={(v) => setOldPassword(v.slice(0, 11))}
              placeholder="Current password"
              placeholderTextColor={theme.textTertiary}
              secureTextEntry
              maxLength={11}
            />
            <Text style={styles.label}>New Password (11 characters)</Text>
            <TextInput
              style={styles.input}
              value={newPassword}
              onChangeText={(v) => setNewPassword(v.slice(0, 11))}
              placeholder="New password"
              placeholderTextColor={theme.textTertiary}
              secureTextEntry
              maxLength={11}
            />
            <Text style={styles.label}>Confirm New Password</Text>
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={(v) => setConfirmPassword(v.slice(0, 11))}
              placeholder="Re-enter new password"
              placeholderTextColor={theme.textTertiary}
              secureTextEntry
              maxLength={11}
            />
            {passwordError && <Text style={styles.errorText}>{passwordError}</Text>}
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowPasswordModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={executePasswordChange}>
                <Text style={styles.confirmText}>Change</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Auth Modal for Edit Settings */}
      <Modal visible={showAuthModal} transparent animationType="fade" onRequestClose={() => setShowAuthModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.infoHeader}>
              <Text style={styles.modalTitle}>Admin Verification Required</Text>
              <TouchableOpacity onPress={() => setShowAuthModal(false)}>
                <X size={22} color={theme.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalIconCircle}>
              <Hash size={36} color={theme.primary} strokeWidth={2} />
            </View>
            <Text style={styles.modalHelper}>
              Enter the 13-digit admin PIN to edit election information.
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
              style={[styles.confirmBtn, pin13.length !== 13 && styles.confirmBtnDisabled]}
              onPress={verifyAndOpenEdit}
              disabled={pin13.length !== 13 || busy}
            >
              {busy ? <ActivityIndicator color={theme.white} /> : (
                <Text style={styles.confirmText}>Verify</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Edit Settings Modal */}
      <Modal visible={showEditSettingsModal} transparent animationType="slide" onRequestClose={() => setShowEditSettingsModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Election Information</Text>
              <TouchableOpacity onPress={() => setShowEditSettingsModal(false)}>
                <X size={24} color={theme.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Admin Name</Text>
              <TextInput
                style={styles.input}
                value={editAdminName}
                onChangeText={setEditAdminName}
                placeholder="Admin name"
                placeholderTextColor={theme.textTertiary}
              />
              <Text style={styles.label}>College Name</Text>
              <TextInput
                style={styles.input}
                value={editCollegeName}
                onChangeText={setEditCollegeName}
                placeholder="College name"
                placeholderTextColor={theme.textTertiary}
              />
              <Text style={styles.label}>Election Name</Text>
              <TextInput
                style={styles.input}
                value={editElectionName}
                onChangeText={setEditElectionName}
                placeholder="Election name"
                placeholderTextColor={theme.textTertiary}
              />
              <Text style={styles.label}>Building Name</Text>
              <TextInput
                style={styles.input}
                value={editBuildingName}
                onChangeText={setEditBuildingName}
                placeholder="Building name"
                placeholderTextColor={theme.textTertiary}
              />
              <Text style={styles.label}>Election Instructions</Text>
              <TextInput
                style={[styles.input, { minHeight: 80 }]}
                value={editInstructions}
                onChangeText={setEditInstructions}
                placeholder="Instructions for voters"
                placeholderTextColor={theme.textTertiary}
                multiline
                textAlignVertical="top"
              />
            </ScrollView>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowEditSettingsModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={saveEditedSettings}>
                <Text style={styles.confirmText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ActionRow({
  icon: Icon,
  label,
  onPress,
  danger,
}: {
  icon: typeof Download;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <TouchableOpacity style={styles.actionRow} onPress={onPress}>
      <View style={[styles.actionIcon, danger && { backgroundColor: '#FFEBEE' }]}>
        <Icon size={20} color={danger ? theme.error : theme.primary} strokeWidth={2} />
      </View>
      <Text style={[styles.actionLabel, danger && { color: theme.error }]}>{label}</Text>
      <ChevronRight size={20} color={theme.textTertiary} strokeWidth={2} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
    marginBottom: spacing.lg,
  },
  statusCard: {
    backgroundColor: theme.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  statusLabel: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
    marginBottom: spacing.xs,
  },
  statusValue: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: theme.primary,
  },
  controlGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  controlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
  },
  controlText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.white,
  },
  subTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: theme.textPrimary,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  actionList: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: theme.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionLabel: {
    flex: 1,
    fontSize: fontSize.md,
    color: theme.textPrimary,
    fontWeight: fontWeight.medium,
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
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
    marginBottom: spacing.sm,
  },
  modalMessage: {
    fontSize: fontSize.md,
    color: theme.textSecondary,
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: theme.surface,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: theme.textSecondary,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: theme.primary,
    alignItems: 'center',
  },
  confirmBtnDisabled: {
    backgroundColor: theme.textTertiary,
  },
  confirmText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.white,
  },
  okBtn: {
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: theme.primary,
    alignItems: 'center',
  },
  okText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.white,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: theme.textPrimary,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  input: {
    borderWidth: 1.5,
    borderColor: theme.border,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: theme.textPrimary,
    backgroundColor: theme.surface,
    marginBottom: spacing.sm,
  },
  errorText: {
    fontSize: fontSize.sm,
    color: theme.error,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.sm,
  },
  modalScroll: {
    maxHeight: 400,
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
    alignSelf: 'center',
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
});
