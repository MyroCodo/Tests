/**
 * Audio caching system with LRU eviction
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as crypto from 'crypto';
import { AudioBuffer, VoiceProfile, AudioFormat } from './types';

/**
 * Cache directory location
 */
const CACHE_DIR = path.join(os.homedir(), '.emergency-tts-presenter', 'cache');

/**
 * Cache entry metadata
 */
export interface CacheEntry {
  key: string;
  audioPath: string;
  format: AudioFormat;
  timestamp: number;
  size: number;
  accessTime: number;
}

/**
 * Cache metadata file
 */
interface CacheMetadata {
  entries: Record<string, CacheEntry>;
  totalSize: number;
}

/**
 * Audio cache manager with LRU eviction
 */
export class AudioCache {
  private cacheDir: string;
  private metadataPath: string;
  private metadata: CacheMetadata;
  private maxCacheSize: number; // in bytes

  constructor(cacheDir: string = CACHE_DIR, maxCacheSizeMB: number = 100) {
    this.cacheDir = cacheDir;
    this.metadataPath = path.join(cacheDir, 'metadata.json');
    this.maxCacheSize = maxCacheSizeMB * 1024 * 1024; // Convert MB to bytes
    this.metadata = {
      entries: {},
      totalSize: 0,
    };
  }

  /**
   * Initialize cache directory and load metadata
   */
  async initialize(): Promise<void> {
    // Create cache directory if it doesn't exist
    if (!fs.existsSync(this.cacheDir)) {
      fs.mkdirSync(this.cacheDir, { recursive: true });
    }

    // Load metadata if it exists
    if (fs.existsSync(this.metadataPath)) {
      try {
        const metadataContent = await fs.promises.readFile(this.metadataPath, 'utf-8');
        this.metadata = JSON.parse(metadataContent);
      } catch (error) {
        console.error('Error loading cache metadata:', error);
        this.metadata = { entries: {}, totalSize: 0 };
      }
    }
  }

  /**
   * Generate cache key from text and voice parameters
   */
  generateCacheKey(text: string, voiceProfile: VoiceProfile): string {
    const data = JSON.stringify({
      text,
      voiceId: voiceProfile.voiceId,
      engine: voiceProfile.engine,
      rate: voiceProfile.rate,
      pitch: voiceProfile.pitch,
      language: voiceProfile.language,
    });
    
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Get cached audio if it exists
   */
  async get(text: string, voiceProfile: VoiceProfile): Promise<AudioBuffer | null> {
    const key = this.generateCacheKey(text, voiceProfile);
    const entry = this.metadata.entries[key];

    if (!entry) {
      return null;
    }

    // Check if file exists
    if (!fs.existsSync(entry.audioPath)) {
      // Remove stale entry
      delete this.metadata.entries[key];
      this.metadata.totalSize -= entry.size;
      await this.saveMetadata();
      return null;
    }

    // Update access time
    entry.accessTime = Date.now();
    await this.saveMetadata();

    // Read audio file
    try {
      const audioData = await fs.promises.readFile(entry.audioPath);
      
      return {
        data: audioData,
        format: entry.format,
        sampleRate: 22050, // Default sample rate
        channels: 1,
        duration: 0, // Duration not stored in cache
      };
    } catch (error) {
      console.error('Error reading cached audio:', error);
      return null;
    }
  }

  /**
   * Store audio in cache
   */
  async set(text: string, voiceProfile: VoiceProfile, audioBuffer: AudioBuffer): Promise<void> {
    const key = this.generateCacheKey(text, voiceProfile);
    const audioPath = path.join(this.cacheDir, `${key}.${audioBuffer.format}`);
    const size = audioBuffer.data.length;

    // Check if we need to evict entries
    await this.evictIfNeeded(size);

    // Write audio file
    await fs.promises.writeFile(audioPath, audioBuffer.data);

    // Update metadata
    const entry: CacheEntry = {
      key,
      audioPath,
      format: audioBuffer.format,
      timestamp: Date.now(),
      size,
      accessTime: Date.now(),
    };

    // Remove old entry if it exists
    if (this.metadata.entries[key]) {
      this.metadata.totalSize -= this.metadata.entries[key].size;
    }

    this.metadata.entries[key] = entry;
    this.metadata.totalSize += size;

    await this.saveMetadata();
  }

  /**
   * Evict cache entries if needed to stay under size limit
   */
  private async evictIfNeeded(newEntrySize: number): Promise<void> {
    // Calculate how much space we need
    const spaceNeeded = this.metadata.totalSize + newEntrySize - this.maxCacheSize;

    if (spaceNeeded <= 0) {
      return; // No eviction needed
    }

    // Sort entries by access time (oldest first)
    const entries = Object.values(this.metadata.entries).sort(
      (a, b) => a.accessTime - b.accessTime
    );

    let spaceFreed = 0;

    // Remove oldest entries until we have enough space
    for (const entry of entries) {
      if (spaceFreed >= spaceNeeded) {
        break;
      }

      // Delete audio file
      try {
        if (fs.existsSync(entry.audioPath)) {
          await fs.promises.unlink(entry.audioPath);
        }
      } catch (error) {
        console.error('Error deleting cached audio file:', error);
      }

      // Remove from metadata
      delete this.metadata.entries[entry.key];
      this.metadata.totalSize -= entry.size;
      spaceFreed += entry.size;
    }

    await this.saveMetadata();
  }

  /**
   * Clear all cache entries
   */
  async clear(): Promise<void> {
    // Delete all audio files
    for (const entry of Object.values(this.metadata.entries)) {
      try {
        if (fs.existsSync(entry.audioPath)) {
          await fs.promises.unlink(entry.audioPath);
        }
      } catch (error) {
        console.error('Error deleting cached audio file:', error);
      }
    }

    // Reset metadata
    this.metadata = {
      entries: {},
      totalSize: 0,
    };

    await this.saveMetadata();
  }

  /**
   * Get cache statistics
   */
  getStats(): { entryCount: number; totalSize: number; maxSize: number } {
    return {
      entryCount: Object.keys(this.metadata.entries).length,
      totalSize: this.metadata.totalSize,
      maxSize: this.maxCacheSize,
    };
  }

  /**
   * Save metadata to disk
   */
  private async saveMetadata(): Promise<void> {
    const metadataJson = JSON.stringify(this.metadata, null, 2);
    await fs.promises.writeFile(this.metadataPath, metadataJson, 'utf-8');
  }
}

/**
 * Singleton instance for global access
 */
let globalAudioCache: AudioCache | null = null;

/**
 * Get or create global audio cache instance
 */
export function getAudioCache(cacheDir?: string, maxCacheSizeMB?: number): AudioCache {
  if (!globalAudioCache) {
    globalAudioCache = new AudioCache(cacheDir, maxCacheSizeMB);
  }
  return globalAudioCache;
}

/**
 * Reset global audio cache (useful for testing)
 */
export function resetAudioCache(): void {
  globalAudioCache = null;
}
