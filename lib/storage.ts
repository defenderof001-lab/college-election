import { supabase } from './supabase';
import type {
  Admin,
  Settings,
  Party,
  Candidate,
  Vote,
  AuditLog,
  MergeHistory,
} from './types';
import { generateDeviceId, generateElectionId } from './security';

// ── Settings ──

export async function getSettings(): Promise<Settings | null> {
  const { data, error } = await supabase
    .from('settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  if (error || !data) return null;
  return {
    setupComplete: data.setup_complete,
    collegeName: data.college_name,
    electionName: data.election_name,
    electionId: data.election_id,
    deviceId: data.device_id,
    buildingName: data.building_name,
    electionStatus: data.election_status,
    electionInstructions: data.election_instructions,
    totalRegisteredStudents: data.total_registered_students,
    createdAt: data.created_at,
  };
}

export async function saveSettings(settings: Settings): Promise<void> {
  const row = {
    id: 1,
    setup_complete: settings.setupComplete,
    college_name: settings.collegeName,
    election_name: settings.electionName,
    election_id: settings.electionId,
    device_id: settings.deviceId,
    building_name: settings.buildingName,
    election_status: settings.electionStatus,
    election_instructions: settings.electionInstructions,
    total_registered_students: settings.totalRegisteredStudents,
    created_at: settings.createdAt,
  };
  const { error } = await supabase.from('settings').upsert(row);
  if (error) throw new Error(error.message);
}

// ── Admin ──

export async function getAdmin(): Promise<Admin | null> {
  const { data, error } = await supabase
    .from('admin')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  if (error || !data) return null;
  return {
    name: data.name,
    pinHash: data.pin_hash,
    pin13Hash: data.pin13_hash,
    masterPasswordHash: data.master_password_hash,
    biometricEnabled: data.biometric_enabled,
    createdAt: data.created_at,
  };
}

export async function saveAdmin(admin: Admin): Promise<void> {
  const row = {
    id: 1,
    name: admin.name,
    pin_hash: admin.pinHash,
    pin13_hash: admin.pin13Hash,
    master_password_hash: admin.masterPasswordHash,
    biometric_enabled: admin.biometricEnabled,
    created_at: admin.createdAt,
  };
  const { error } = await supabase.from('admin').upsert(row);
  if (error) throw new Error(error.message);
}

// ── Parties ──

export async function getParties(): Promise<Party[]> {
  const { data, error } = await supabase.from('parties').select('*');
  if (error || !data) return [];
  return data.map((r: any) => ({
    id: r.id,
    name: r.name,
    iconUrl: r.icon_url ?? undefined,
  }));
}



// ── Candidates ──

export async function getCandidates(): Promise<Candidate[]> {
  const { data, error } = await supabase.from('candidates').select('*');
  if (error || !data) return [];
  return data.map((r: any) => ({
    id: r.id,
    name: r.name,
    photoUrl: r.photo_url ?? '',
    partyId: r.party_id,
  }));
}



// ── Votes ──

export async function getVotes(): Promise<Vote[]> {
  const { data, error } = await supabase.from('votes').select('*');
  if (error || !data) return [];
  return data.map((r: any) => ({
    id: r.id,
    partyId: r.party_id,
    candidateId: r.candidate_id ?? '',
    studentId: r.student_id ?? null,
    timestamp: r.timestamp,
    deviceHash: r.device_hash ?? '',
  }));
}



// ── Audit Logs ──

export async function getAuditLogs(): Promise<AuditLog[]> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(500);
  if (error || !data) return [];
  return data.map((r: any) => ({
    id: r.id,
    action: r.action,
    detail: r.detail,
    timestamp: r.timestamp,
  }));
}

export async function addAuditLog(action: string, detail: string): Promise<void> {
  const { error } = await supabase.from('audit_logs').insert({
    action,
    detail,
    timestamp: Date.now(),
  });
  if (error) throw new Error(error.message);
}

// ── Merge History ──

export async function getMergeHistory(): Promise<MergeHistory[]> {
  const { data, error } = await supabase
    .from('merge_history')
    .select('*')
    .order('timestamp', { ascending: false });
  if (error || !data) return [];
  return data.map((r: any) => ({
    id: r.id,
    sourceDeviceId: r.source_device_id,
    sourceDeviceName: r.source_device_name,
    votesImported: r.votes_imported,
    timestamp: r.timestamp,
    verified: r.verified,
  }));
}

export async function addMergeHistory(entry: MergeHistory): Promise<void> {
  const { error } = await supabase.from('merge_history').insert({
    id: entry.id,
    source_device_id: entry.sourceDeviceId,
    source_device_name: entry.sourceDeviceName,
    votes_imported: entry.votesImported,
    timestamp: entry.timestamp,
    verified: entry.verified,
  });
  if (error) throw new Error(error.message);
}

// ── Setup & Reset ──

export async function isSetupComplete(): Promise<boolean> {
  const s = await getSettings();
  return !!s?.setupComplete;
}

export async function initializeSettings(
  collegeName: string,
  electionName: string,
  buildingName: string,
  instructions: string
): Promise<Settings> {
  const settings: Settings = {
    setupComplete: true,
    collegeName,
    electionName,
    electionId: generateElectionId(),
    deviceId: generateDeviceId(),
    buildingName,
    electionStatus: 'not_started',
    electionInstructions: instructions,
    totalRegisteredStudents: 0,
    createdAt: Date.now(),
  };
  await saveSettings(settings);
  await addAuditLog('SETUP', `Setup completed for ${collegeName} - ${electionName}`);
  return settings;
}

export async function resetElectionData(): Promise<void> {
  await supabase.from('votes').delete().gte('timestamp', 0);
  await supabase.from('candidates').delete().gte('created_at', 0);
  await supabase.from('parties').delete().gte('created_at', 0);
  await supabase.from('merge_history').delete().gte('timestamp', 0);
  const settings = await getSettings();
  if (settings) {
    await saveSettings({ ...settings, electionStatus: 'not_started' });
  }
  await addAuditLog('RESET', 'Election data reset (parties, candidates, votes cleared)');
}

export async function updateAdminPassword(newPasswordHash: string): Promise<void> {
  const admin = await getAdmin();
  if (!admin) return;
  await saveAdmin({ ...admin, masterPasswordHash: newPasswordHash });
  await addAuditLog('ADMIN_PASSWORD_CHANGE', 'Admin master password changed');
}
