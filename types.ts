export interface CandidateProfile {
  name: string;
  role: string;
  bio: string;
  superpower: string;
  growthAreas: string[];
  misconception: string;
  pushingBoundaries: string;
}

export enum ConnectionState {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR',
}

export interface AudioVolumeState {
  input: number;
  output: number;
}

declare global {
  interface Window {
    webkitAudioContext: typeof AudioContext;
  }
}