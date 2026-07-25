import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  Image,
  Platform,
} from 'react-native';
import { useApp } from '@/lib/AppContext';
import { theme, spacing, fontSize, fontWeight, radius } from '@/lib/theme';
import { Plus, Trash2, Pencil, X, Upload, User } from 'lucide-react-native';
import type { Party } from '@/lib/types';

type InfoModal = { title: string; message: string } | null;
type ConfirmModal = { title: string; message: string; onConfirm: () => void } | null;

export function PartiesSection() {
  const { parties, candidates, addParty, updateParty, deleteParty, addCandidate, deleteCandidate } = useApp();
  const [editingParty, setEditingParty] = useState<Party | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [iconUrl, setIconUrl] = useState<string | undefined>(undefined);
  const [candidateName, setCandidateName] = useState('');
  const [infoModal, setInfoModal] = useState<InfoModal>(null);
  const [confirmModal, setConfirmModal] = useState<ConfirmModal>(null);

  const openNew = () => {
    setEditingParty(null);
    setName('');
    setIconUrl(undefined);
    setCandidateName('');
    setShowForm(true);
  };

  const openEdit = (p: Party) => {
    setEditingParty(p);
    setName(p.name);
    setIconUrl(p.iconUrl);
    const c = candidates.find((c) => c.partyId === p.id);
    setCandidateName(c?.name ?? '');
    setShowForm(true);
  };

  const handleIconUpload = () => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e: Event) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setIconUrl(reader.result as string);
        reader.readAsDataURL(file);
      };
      input.click();
    } else {
      setInfoModal({ title: 'Icon Upload', message: 'Icon upload is available on web.' });
    }
  };

  const save = async () => {
    if (name.trim().length < 2) {
      setInfoModal({ title: 'Invalid', message: 'Cabinet name must be at least 2 characters.' });
      return;
    }
    if (!iconUrl) {
      setInfoModal({ title: 'Icon Required', message: 'Please upload a cabinet icon image.' });
      return;
    }
    if (editingParty) {
      await updateParty(editingParty.id, {
        name: name.trim(),
        iconUrl,
      });
      const existing = candidates.find((c) => c.partyId === editingParty.id);
      if (!existing && candidateName.trim()) {
        await addCandidate({ name: candidateName.trim(), photoUrl: '', partyId: editingParty.id });
      }
    } else {
      const newId = await addParty({
        name: name.trim(),
        iconUrl,
      });
      if (candidateName.trim()) {
        await addCandidate({ name: candidateName.trim(), photoUrl: '', partyId: newId });
      }
    }
    setShowForm(false);
  };

  const remove = (p: Party) => {
    setConfirmModal({
      title: 'Delete Cabinet',
      message: `Delete "${p.name}"? This also removes its candidate.`,
      onConfirm: async () => {
        const c = candidates.find((c) => c.partyId === p.id);
        if (c) await deleteCandidate(c.id);
        await deleteParty(p.id);
        setConfirmModal(null);
      },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Cabinets & Candidates</Text>
        <TouchableOpacity style={styles.addButton} onPress={openNew}>
          <Plus size={20} color={theme.white} strokeWidth={2} />
          <Text style={styles.addText}>Add</Text>
        </TouchableOpacity>
      </View>

      {parties.length === 0 ? (
        <Text style={styles.empty}>No cabinets yet. Tap "Add" to create one.</Text>
      ) : (
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          {parties.map((p) => {
            const c = candidates.find((c) => c.partyId === p.id);
            return (
              <View key={p.id} style={styles.partyItem}>
                {p.iconUrl ? (
                  <Image source={{ uri: p.iconUrl }} style={styles.iconImage} resizeMode="cover" />
                ) : (
                  <View style={styles.iconPlaceholder}>
                    <User size={24} color={theme.textTertiary} strokeWidth={1.5} />
                  </View>
                )}
                <View style={styles.partyInfo}>
                  <Text style={styles.partyName}>{p.name}</Text>
                  <Text style={styles.candidateName}>
                    {c ? c.name : 'No candidate'}
                  </Text>
                </View>
                <TouchableOpacity style={styles.iconBtn} onPress={() => openEdit(p)}>
                  <Pencil size={18} color={theme.textSecondary} strokeWidth={2} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconBtn} onPress={() => remove(p)}>
                  <Trash2 size={18} color={theme.error} strokeWidth={2} />
                </TouchableOpacity>
              </View>
            );
          })}
        </ScrollView>
      )}

      <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingParty ? 'Edit Cabinet' : 'New Cabinet'}</Text>
              <TouchableOpacity onPress={() => setShowForm(false)}>
                <X size={24} color={theme.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Cabinet Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Unity Front"
                placeholderTextColor={theme.textTertiary}
              />

              <Text style={styles.label}>Cabinet Icon (upload from device)</Text>
              <TouchableOpacity style={styles.uploadArea} onPress={handleIconUpload}>
                {iconUrl ? (
                  <Image source={{ uri: iconUrl }} style={styles.previewIcon} resizeMode="cover" />
                ) : (
                  <View style={styles.uploadPlaceholder}>
                    <Upload size={28} color={theme.textTertiary} strokeWidth={2} />
                    <Text style={styles.uploadText}>Tap to upload icon</Text>
                  </View>
                )}
              </TouchableOpacity>
              {iconUrl && (
                <TouchableOpacity
                  style={styles.removeIconBtn}
                  onPress={() => setIconUrl(undefined)}
                >
                  <Trash2 size={14} color={theme.error} strokeWidth={2} />
                  <Text style={styles.removeIconText}>Remove icon</Text>
                </TouchableOpacity>
              )}

              <Text style={styles.label}>Candidate Name</Text>
              <TextInput
                style={styles.input}
                value={candidateName}
                onChangeText={setCandidateName}
                placeholder="e.g. Priya Sharma"
                placeholderTextColor={theme.textTertiary}
              />
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setShowForm(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={save}>
                <Text style={styles.saveText}>{editingParty ? 'Save Changes' : 'Create Cabinet'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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

      <Modal visible={!!confirmModal} transparent animationType="fade" onRequestClose={() => setConfirmModal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{confirmModal?.title}</Text>
            <Text style={styles.modalMessage}>{confirmModal?.message}</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setConfirmModal(null)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveButton, { backgroundColor: theme.error }]}
                onPress={() => confirmModal?.onConfirm()}
              >
                <Text style={styles.saveText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: theme.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  addText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: theme.white,
  },
  empty: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  list: {
    maxHeight: 500,
  },
  partyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  iconImage: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  iconPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  partyInfo: {
    flex: 1,
  },
  partyName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: theme.textPrimary,
  },
  candidateName: {
    fontSize: fontSize.sm,
    color: theme.textSecondary,
  },
  iconBtn: {
    padding: spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: theme.white,
    borderRadius: radius.xl,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 420,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: theme.textPrimary,
  },
  modalScroll: {
    maxHeight: 380,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: theme.surface,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: theme.textSecondary,
  },
  saveButton: {
    flex: 1,
    backgroundColor: theme.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  saveText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: theme.white,
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  modalMessage: {
    fontSize: fontSize.md,
    color: theme.textSecondary,
    marginBottom: spacing.xl,
    lineHeight: 22,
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
  uploadArea: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.border,
    borderRadius: radius.md,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
    backgroundColor: theme.surface,
  },
  uploadPlaceholder: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  uploadText: {
    fontSize: fontSize.sm,
    color: theme.textTertiary,
  },
  previewIcon: {
    width: 100,
    height: 100,
    borderRadius: radius.md,
  },
  removeIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
    alignSelf: 'flex-start',
  },
  removeIconText: {
    fontSize: fontSize.xs,
    color: theme.error,
    fontWeight: fontWeight.medium,
  },
});
