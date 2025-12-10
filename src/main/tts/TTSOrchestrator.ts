/**
 * TTS Orchestrator - Manages TTS engine selection, caching, and fallback logic
 */

import { AudioBuffer, VoiceProfile, Voice, TTSConfig } from '../../shared/types';
import { AudioCache, getAudioCache } from '../../shared/audioCache';
import { AWSPollyAdapter, PollyOptions } from './AWSPollyAdapter';
import { LocalTTSAdapter, getLocalTTSAdapter } from './LocalTTSAdapter';
import { getErrorLogger, ErrorLogger } from '../../shared/errorLogger';

/**
 * TTS Orchestrator interface
 */
export interface ITTSOrchestrator {
  synthesize(text: string, voiceProfile: VoiceProfile): Promise<AudioBuffer>;
  getAvailableVoices(): Promise<Voice[]>;
  setPreferredEngine(engine: 'aws' | 'local'): void;
  clearCache(): Promise<void>;
}

/**
 * TTS Orchestrator implementation
 */
export class TTSOrchestrator implements ITTSOrchestrator {
  private audioCache: AudioCache;
  private awsAdapter: AWSPollyAdapter | null = null;
  private localAdapter: LocalTTSAdapter | null = null;
  private preferredEngine: 'aws' | 'local';
  private config: TTSConfig;
  private errorLogger: ErrorLogger;

  constructor(config: TTSConfig) {
    this.config = config;
    this.preferredEngine = config.preferredEngine;
    this.audioCache = getAudioCache(undefined, config.maxCacheSize);
    this.errorLogger = getErrorLogger();
  }

  /**
   * Initialize the orchestrator and its adapters
   */
  async initialize(): Promise<void> {
    this.errorLogger.info('TTSOrchestrator', 'Initializing TTS orchestrator');
    
    // Initialize cache
    try {
      await this.audioCache.initialize();
      this.errorLogger.info('TTSOrchestrator', 'Audio cache initialized');
    } catch (error) {
      this.errorLogger.error('TTSOrchestrator', 'Failed to initialize audio cache', error as Error);
      throw error;
    }

    // Initialize AWS adapter if credentials are available
    if (this.config.awsCredentials || this.preferredEngine === 'aws') {
      try {
        this.awsAdapter = new AWSPollyAdapter(
          this.config.awsRegion,
          this.config.awsCredentials
        );
        this.errorLogger.info('TTSOrchestrator', 'AWS Polly adapter initialized');
      } catch (error) {
        this.errorLogger.error('TTSOrchestrator', 'Failed to initialize AWS Polly adapter', error as Error);
        console.error('Failed to initialize AWS Polly adapter:', error);
      }
    }

    // Initialize local adapter
    try {
      this.localAdapter = await getLocalTTSAdapter();
      if (this.localAdapter) {
        const isAvailable = await this.localAdapter.isAvailable();
        if (!isAvailable) {
          this.errorLogger.warn('TTSOrchestrator', 'Local TTS adapter is not available on this platform');
          console.warn('Local TTS adapter is not available on this platform');
          this.localAdapter = null;
        } else {
          this.errorLogger.info('TTSOrchestrator', 'Local TTS adapter initialized');
        }
      }
    } catch (error) {
      this.errorLogger.error('TTSOrchestrator', 'Failed to initialize local TTS adapter', error as Error);
      console.error('Failed to initialize local TTS adapter:', error);
    }
    
    // Ensure at least one adapter is available
    if (!this.awsAdapter && !this.localAdapter) {
      const error = new Error('No TTS adapters available. Please configure AWS Polly or install a local TTS engine.');
      this.errorLogger.error('TTSOrchestrator', 'No TTS adapters available', error);
      throw error;
    }
  }

  /**
   * Synthesize text to speech
   * Checks cache first, then routes to appropriate TTS engine with fallback
   */
  async synthesize(text: string, voiceProfile: VoiceProfile): Promise<AudioBuffer> {
    // Check cache first if enabled
    if (this.config.cacheEnabled) {
      const cachedAudio = await this.audioCache.get(text, voiceProfile);
      if (cachedAudio) {
        console.log('Cache hit for text:', text.substring(0, 50));
        return cachedAudio;
      }
    }

    // Route to appropriate engine based on voice profile (takes precedence) or preference
    let audioBuffer: AudioBuffer;

    // Voice profile engine takes precedence over preferred engine
    const useAWS = voiceProfile.engine === 'aws' || 
                   (voiceProfile.engine !== 'local' && this.preferredEngine === 'aws');

    if (useAWS) {
      try {
        audioBuffer = await this.synthesizeWithAWS(text, voiceProfile);
      } catch (error) {
        // Detect AWS Polly failures and fall back to local TTS
        const errorMessage = error instanceof Error ? error.message : String(error);
        
        if (this.isAWSFailure(errorMessage)) {
          this.errorLogger.warn('TTSOrchestrator', 'AWS Polly failed, attempting fallback to local TTS', {
            error: errorMessage
          });
          console.warn('AWS Polly failed, falling back to local TTS:', errorMessage);
          this.logFallbackEvent('aws-to-local', errorMessage);
          
          // Attempt fallback to local TTS
          if (this.localAdapter) {
            try {
              audioBuffer = await this.synthesizeWithLocal(text, voiceProfile);
              this.errorLogger.info('TTSOrchestrator', 'Successfully fell back to local TTS');
            } catch (fallbackError) {
              this.errorLogger.error('TTSOrchestrator', 'Fallback to local TTS also failed', fallbackError as Error);
              throw new Error(`AWS Polly failed and local TTS fallback also failed: ${errorMessage}`);
            }
          } else {
            const noFallbackError = new Error(`AWS Polly failed and no local TTS available: ${errorMessage}`);
            this.errorLogger.error('TTSOrchestrator', 'No fallback available', noFallbackError);
            throw noFallbackError;
          }
        } else {
          this.errorLogger.error('TTSOrchestrator', 'AWS Polly synthesis failed', error as Error);
          throw error;
        }
      }
    } else {
      audioBuffer = await this.synthesizeWithLocal(text, voiceProfile);
    }

    // Cache the result if enabled
    if (this.config.cacheEnabled) {
      await this.audioCache.set(text, voiceProfile, audioBuffer);
    }

    return audioBuffer;
  }

  /**
   * Detect if an error is an AWS Polly failure that should trigger fallback
   */
  private isAWSFailure(errorMessage: string): boolean {
    const failurePatterns = [
      'network timeout',
      'timeout',
      'ECONNREFUSED',
      'ETIMEDOUT',
      'ENOTFOUND',
      'auth',
      'credential',
      'unauthorized',
      'forbidden',
      'rate limit',
      'throttl',
      'service unavailable',
      'connection',
    ];

    const lowerMessage = errorMessage.toLowerCase();
    return failurePatterns.some(pattern => lowerMessage.includes(pattern));
  }

  /**
   * Log fallback events for debugging
   */
  private logFallbackEvent(fallbackType: string, reason: string): void {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] TTS Fallback: ${fallbackType} - Reason: ${reason}`);
  }

  /**
   * Synthesize using AWS Polly
   */
  private async synthesizeWithAWS(
    text: string,
    voiceProfile: VoiceProfile
  ): Promise<AudioBuffer> {
    if (!this.awsAdapter) {
      throw new Error('AWS Polly adapter is not initialized');
    }

    const options: PollyOptions = {
      engine: 'neural', // Use neural engine for better quality
      rate: `${Math.round(voiceProfile.rate * 100)}%`,
      pitch: voiceProfile.pitch === 1.0 ? 'default' : `${Math.round((voiceProfile.pitch - 1.0) * 100)}%`,
      outputFormat: 'mp3',
    };

    return await this.awsAdapter.synthesize(text, voiceProfile.voiceId, options);
  }

  /**
   * Synthesize using local TTS
   */
  private async synthesizeWithLocal(
    text: string,
    voiceProfile: VoiceProfile
  ): Promise<AudioBuffer> {
    if (!this.localAdapter) {
      throw new Error('Local TTS adapter is not initialized');
    }

    const options = {
      rate: voiceProfile.rate,
      pitch: voiceProfile.pitch,
      volume: 1.0,
    };

    return await this.localAdapter.synthesize(text, voiceProfile.voiceId, options);
  }

  /**
   * Get available voices from all engines
   */
  async getAvailableVoices(): Promise<Voice[]> {
    const voices: Voice[] = [];

    // Get AWS voices if available
    if (this.awsAdapter) {
      try {
        const awsVoices = await this.awsAdapter.listVoices();
        voices.push(...awsVoices);
      } catch (error) {
        console.error('Failed to list AWS voices:', error);
      }
    }

    // Get local voices if available
    if (this.localAdapter) {
      try {
        const localVoices = await this.localAdapter.listVoices();
        voices.push(...localVoices);
      } catch (error) {
        console.error('Failed to list local voices:', error);
      }
    }

    return voices;
  }

  /**
   * Set preferred TTS engine
   */
  setPreferredEngine(engine: 'aws' | 'local'): void {
    this.preferredEngine = engine;
  }

  /**
   * Clear audio cache
   */
  async clearCache(): Promise<void> {
    await this.audioCache.clear();
  }
}

