/**
 * Core data models and types for Emergency TTS Presenter
 */

/**
 * Voice profile configuration for TTS synthesis
 */
export interface VoiceProfile {
  id: string;
  name: string;
  engine: 'aws' | 'local';
  voiceId: string;
  language: string;
  rate: number; // 0.5 to 2.0 (50% to 200%)
  pitch: number; // 0.8 to 1.2 (-20% to +20%)
}

/**
 * A block of text within a script
 */
export interface ScriptBlock {
  id: string;
  text: string;
  startLine: number;
  endLine: number;
}

/**
 * A complete script with segmented blocks
 */
export interface Script {
  filePath: string;
  content: string;
  blocks: ScriptBlock[];
  currentBlockIndex: number;
}

/**
 * Audio buffer with metadata
 */
export interface AudioBuffer {
  data: Buffer;
  format: AudioFormat;
  sampleRate: number;
  channels: number;
  duration: number; // in seconds
}

/**
 * Supported audio formats
 */
export type AudioFormat = 'mp3' | 'wav' | 'pcm';

/**
 * Application configuration
 */
export interface AppConfig {
  tts: TTSConfig;
  audio: AudioConfig;
  ui: UIConfig;
  shortcuts: Record<string, string>;
}

/**
 * TTS engine configuration
 */
export interface TTSConfig {
  preferredEngine: 'aws' | 'local';
  awsRegion: string;
  awsCredentials?: AWSCredentials;
  defaultVoiceProfile: VoiceProfile;
  cacheEnabled: boolean;
  maxCacheSize: number; // in MB
}

/**
 * AWS credentials for Polly access
 */
export interface AWSCredentials {
  accessKeyId: string;
  secretAccessKey: string;
}

/**
 * Audio playback configuration
 */
export interface AudioConfig {
  defaultVolume: number; // 0.0 to 1.0
  outputDeviceId?: string;
}

/**
 * UI configuration
 */
export interface UIConfig {
  fontSize: number;
  theme: 'light' | 'dark';
  presentationMode: boolean;
}

/**
 * TTS engine response for AWS Polly
 */
export interface PollyResponse {
  audioStream: Buffer;
  contentType: string;
  requestCharacters: number;
}

/**
 * TTS engine response for local TTS
 */
export interface LocalTTSResponse {
  audioBuffer: Buffer;
  format: AudioFormat;
  success: boolean;
  error?: string;
}

/**
 * Voice information from TTS engine
 */
export interface Voice {
  id: string;
  name: string;
  language: string;
  gender?: 'male' | 'female' | 'neutral';
  engine: 'aws' | 'local';
}

/**
 * Playback state enumeration
 */
export enum PlaybackState {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  STOPPED = 'STOPPED',
  ERROR = 'ERROR'
}
