export type ElectionStatus = 'not_started' | 'running' | 'paused' | 'ended';

export interface Admin {
  name: string;
  pinHash: string;
  pin13Hash: string;
  masterPasswordHash: string;
  biometricEnabled: boolean;
  createdAt: number;
}

export interface Settings {
  setupComplete: boolean;
  collegeName: string;
  electionName: string;
  electionId: string;
  deviceId: string;
  buildingName: string;
  electionStatus: ElectionStatus;
  electionInstructions: string;
  totalRegisteredStudents: number;
  createdAt: number;
}

export interface Party {
  id: string;
  name: string;
  iconUrl?: string;
}

export interface Candidate {
  id: string;
  name: string;
  photoUrl: string;
  partyId: string;
}

export interface Student {
  id: string;
  rollNumber: string;
  name: string;
  hasVoted: boolean;
}

export interface Vote {
  id: string;
  partyId: string;
  candidateId: string;
  studentId: string | null;
  timestamp: number;
  deviceHash: string;
}

export interface AuditLog {
  id: string;
  action: string;
  detail: string;
  timestamp: number;
}

export interface MergeHistory {
  id: string;
  sourceDeviceId: string;
  sourceDeviceName: string;
  votesImported: number;
  timestamp: number;
  verified: boolean;
}

export interface ElectionStats {
  totalVotes: number;
  partyVotes: { partyId: string; partyName: string; count: number }[];
}
