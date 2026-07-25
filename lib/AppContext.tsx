import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type {
  Settings,
  Party,
  Candidate,
  Vote,
  AuditLog,
  MergeHistory,
  ElectionStats,
} from './types';
import {
  getSettings,
  saveSettings,
  getParties,
  getCandidates,
  getVotes,
  getAuditLogs,
  addAuditLog,
  getMergeHistory,
  addMergeHistory,
  isSetupComplete,
  resetElectionData,
  updateAdminPassword,
  getAdmin,
} from './storage';
import { supabase } from './supabase';
import { generateId, deviceHash, hashSecret, verifySecret } from './security';

interface AppContextValue {
  loaded: boolean;
  setupComplete: boolean;
  settings: Settings | null;
  parties: Party[];
  candidates: Candidate[];
  votes: Vote[];
  auditLogs: AuditLog[];
  mergeHistory: MergeHistory[];
  stats: ElectionStats;
  refresh: () => Promise<void>;
  setSettings: (s: Settings) => Promise<void>;
  addParty: (p: Omit<Party, 'id'>) => Promise<string>;
  updateParty: (id: string, p: Partial<Party>) => Promise<void>;
  deleteParty: (id: string) => Promise<void>;
  addCandidate: (c: Omit<Candidate, 'id'>) => Promise<void>;
  updateCandidate: (id: string, c: Partial<Candidate>) => Promise<void>;
  deleteCandidate: (id: string) => Promise<void>;
  castVote: (partyId: string, candidateId: string) => Promise<void>;
  setElectionStatus: (status: Settings['electionStatus']) => Promise<void>;
  addMergeRecord: (sourceDeviceId: string, sourceDeviceName: string, count: number) => Promise<void>;
  resetElectionData: () => Promise<void>;
  changeAdminPassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
  verifyAdminPin: (pin: string) => Promise<boolean>;
  verifyAdminPassword: (password: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [setupComplete, setSetupComplete] = useState(false);
  const [settings, setSettingsState] = useState<Settings | null>(null);
  const [parties, setParties] = useState<Party[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [mergeHistory, setMergeHistory] = useState<MergeHistory[]>([]);

  const refresh = useCallback(async () => {
    const [s, p, c, v, al, mh, complete] = await Promise.all([
      getSettings(),
      getParties(),
      getCandidates(),
      getVotes(),
      getAuditLogs(),
      getMergeHistory(),
      isSetupComplete(),
    ]);
    setSettingsState(s);
    setParties(p);
    setCandidates(c);
    setVotes(v);
    setAuditLogs(al);
    setMergeHistory(mh);
    setSetupComplete(complete);
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoaded(true));
  }, [refresh]);

  const stats: ElectionStats = {
    totalVotes: votes.length,
    partyVotes: parties.map((p) => ({
      partyId: p.id,
      partyName: p.name,
      count: votes.filter((v) => v.partyId === p.id).length,
    })),
  };

  const updateSettings = async (s: Settings) => {
    await saveSettings(s);
    setSettingsState(s);
  };

  const addParty: AppContextValue['addParty'] = async (p) => {
    const id = generateId();
    const { error } = await supabase.from('parties').insert({
      id,
      name: p.name,
      icon_url: p.iconUrl ?? null,
      created_at: Date.now(),
    });
    if (error) throw new Error(error.message);
    setParties((prev) => [...prev, { id, ...p }]);
    await addAuditLog('PARTY_ADD', `Added party: ${p.name}`);
    return id;
  };

  const updateParty: AppContextValue['updateParty'] = async (id, patch) => {
    const update: any = {};
    if (patch.name !== undefined) update.name = patch.name;
    if (patch.iconUrl !== undefined) update.icon_url = patch.iconUrl ?? null;
    const { error } = await supabase.from('parties').update(update).eq('id', id);
    if (error) throw new Error(error.message);
    setParties((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    await addAuditLog('PARTY_EDIT', `Edited party ${id}`);
  };

  const deleteParty: AppContextValue['deleteParty'] = async (id) => {
    const { error } = await supabase.from('parties').delete().eq('id', id);
    if (error) throw new Error(error.message);
    setParties((prev) => prev.filter((p) => p.id !== id));
    setCandidates((prev) => prev.filter((c) => c.partyId !== id));
    setVotes((prev) => prev.filter((v) => v.partyId !== id));
    await addAuditLog('PARTY_DELETE', `Deleted party ${id}`);
  };

  const addCandidate: AppContextValue['addCandidate'] = async (c) => {
    const id = generateId();
    const { error } = await supabase.from('candidates').insert({
      id,
      name: c.name,
      photo_url: c.photoUrl,
      party_id: c.partyId,
      created_at: Date.now(),
    });
    if (error) throw new Error(error.message);
    setCandidates((prev) => [...prev, { id, ...c }]);
    await addAuditLog('CANDIDATE_ADD', `Added candidate: ${c.name}`);
  };

  const updateCandidate: AppContextValue['updateCandidate'] = async (id, patch) => {
    const update: any = {};
    if (patch.name !== undefined) update.name = patch.name;
    if (patch.photoUrl !== undefined) update.photo_url = patch.photoUrl;
    if (patch.partyId !== undefined) update.party_id = patch.partyId;
    const { error } = await supabase.from('candidates').update(update).eq('id', id);
    if (error) throw new Error(error.message);
    setCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    await addAuditLog('CANDIDATE_EDIT', `Edited candidate ${id}`);
  };

  const deleteCandidate: AppContextValue['deleteCandidate'] = async (id) => {
    const { error } = await supabase.from('candidates').delete().eq('id', id);
    if (error) throw new Error(error.message);
    setCandidates((prev) => prev.filter((c) => c.id !== id));
    await addAuditLog('CANDIDATE_DELETE', `Deleted candidate ${id}`);
  };

  const castVote: AppContextValue['castVote'] = async (partyId, candidateId) => {
    const dh = await deviceHash(settings?.deviceId ?? 'unknown');
    const id = generateId();
    const { error } = await supabase.from('votes').insert({
      id,
      party_id: partyId,
      candidate_id: candidateId || null,
      student_id: null,
      timestamp: Date.now(),
      device_hash: dh,
    });
    if (error) throw new Error(error.message);
    setVotes((prev) => [...prev, {
      id,
      partyId,
      candidateId,
      studentId: null,
      timestamp: Date.now(),
      deviceHash: dh,
    }]);
    await addAuditLog('VOTE_CAST', `Vote recorded for party ${partyId}`);
  };

  const setElectionStatus: AppContextValue['setElectionStatus'] = async (status) => {
    if (!settings) return;
    const updated = { ...settings, electionStatus: status };
    await updateSettings(updated);
    await addAuditLog('ELECTION_STATUS', `Election status changed to ${status}`);
  };

  const addMergeRecord: AppContextValue['addMergeRecord'] = async (
    sourceDeviceId,
    sourceDeviceName,
    count
  ) => {
    const entry: MergeHistory = {
      id: generateId(),
      sourceDeviceId,
      sourceDeviceName,
      votesImported: count,
      timestamp: Date.now(),
      verified: true,
    };
    await addMergeHistory(entry);
    setMergeHistory((prev) => [entry, ...prev]);
  };

  const resetElectionDataFn: AppContextValue['resetElectionData'] = async () => {
    await resetElectionData();
    setParties([]);
    setCandidates([]);
    setVotes([]);
    setMergeHistory([]);
    const s = await getSettings();
    setSettingsState(s);
    setAuditLogs(await getAuditLogs());
  };

  const changeAdminPassword: AppContextValue['changeAdminPassword'] = async (oldPassword, newPassword) => {
    const admin = await getAdmin();
    if (!admin) return false;
    const ok = await verifySecret(oldPassword, admin.masterPasswordHash);
    if (!ok) return false;
    const newHash = await hashSecret(newPassword);
    await updateAdminPassword(newHash);
    setAuditLogs(await getAuditLogs());
    return true;
  };

  const verifyAdminPin: AppContextValue['verifyAdminPin'] = async (pin) => {
    const admin = await getAdmin();
    if (!admin) return false;
    return verifySecret(pin, admin.pin13Hash);
  };

  const verifyAdminPassword: AppContextValue['verifyAdminPassword'] = async (password) => {
    const admin = await getAdmin();
    if (!admin) return false;
    return verifySecret(password, admin.masterPasswordHash);
  };

  return (
    <AppContext.Provider
      value={{
        loaded,
        setupComplete,
        settings,
        parties,
        candidates,
        votes,
        auditLogs,
        mergeHistory,
        stats,
        refresh,
        setSettings: updateSettings,
        addParty,
        updateParty,
        deleteParty,
        addCandidate,
        updateCandidate,
        deleteCandidate,
        castVote,
        setElectionStatus,
        addMergeRecord,
        resetElectionData: resetElectionDataFn,
        changeAdminPassword,
        verifyAdminPin,
        verifyAdminPassword,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
