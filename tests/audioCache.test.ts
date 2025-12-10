/**
 * Unit tests for audio cache management
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { AudioCache } from '../src/shared/audioCache';
import { VoiceProfile, AudioBuffer } from '../src/shared/types';

/**
 * Create a temporary cache directory for testing
 */
function createTempCacheDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'tts-cache-test-'));
}

/**
 * Clean up temporary cache directory
 */
function cleanupTempCache(cacheDir: string): void {
  try {
    if (fs.existsSync(cacheDir)) {
      const files = fs.readdirSync(cacheDir);
      for (const file of files) {
        fs.unlinkSync(path.join(cacheDir, file));
      }
      fs.rmdirSync(cacheDir);
    }
  } catch (error) {
    // Ignore cleanup errors
  }
}

/**
 * Create a test voice profile
 */
function createTestVoiceProfile(overrides?: Partial<VoiceProfile>): VoiceProfile {
  return {
    id: 'test-voice',
    name: 'Test Voice',
    engine: 'local',
    voiceId: 'test',
    language: 'en-US',
    rate: 1.0,
    pitch: 1.0,
    ...overrides,
  };
}

/**
 * Create a test audio buffer
 */
function createTestAudioBuffer(size: number = 1000): AudioBuffer {
  return {
    data: Buffer.alloc(size, 'a'),
    format: 'mp3',
    sampleRate: 22050,
    channels: 1,
    duration: 1.0,
  };
}

describe('AudioCache', () => {
  describe('Cache hit/miss scenarios', () => {
    test('should return null for cache miss', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        const cache = new AudioCache(cacheDir, 100);
        await cache.initialize();

        const result = await cache.get('test text', createTestVoiceProfile());
        expect(result).toBeNull();
      } finally {
        cleanupTempCache(cacheDir);
      }
    });

    test('should return cached audio for cache hit', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        const cache = new AudioCache(cacheDir, 100);
        await cache.initialize();

        const text = 'test text';
        const voiceProfile = createTestVoiceProfile();
        const audioBuffer = createTestAudioBuffer();

        await cache.set(text, voiceProfile, audioBuffer);
        const result = await cache.get(text, voiceProfile);

        expect(result).not.toBeNull();
        expect(result?.data.equals(audioBuffer.data)).toBe(true);
        expect(result?.format).toBe(audioBuffer.format);
      } finally {
        cleanupTempCache(cacheDir);
      }
    });

    test('should differentiate cache entries by text', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        const cache = new AudioCache(cacheDir, 100);
        await cache.initialize();

        const voiceProfile = createTestVoiceProfile();
        const audioBuffer1 = createTestAudioBuffer(1000);
        const audioBuffer2 = createTestAudioBuffer(2000);

        await cache.set('text 1', voiceProfile, audioBuffer1);
        await cache.set('text 2', voiceProfile, audioBuffer2);

        const result1 = await cache.get('text 1', voiceProfile);
        const result2 = await cache.get('text 2', voiceProfile);

        expect(result1?.data.equals(audioBuffer1.data)).toBe(true);
        expect(result2?.data.equals(audioBuffer2.data)).toBe(true);
      } finally {
        cleanupTempCache(cacheDir);
      }
    });

    test('should differentiate cache entries by voice parameters', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        const cache = new AudioCache(cacheDir, 100);
        await cache.initialize();

        const text = 'same text';
        const voiceProfile1 = createTestVoiceProfile({ rate: 1.0 });
        const voiceProfile2 = createTestVoiceProfile({ rate: 1.5 });
        const audioBuffer1 = createTestAudioBuffer(1000);
        const audioBuffer2 = createTestAudioBuffer(2000);

        await cache.set(text, voiceProfile1, audioBuffer1);
        await cache.set(text, voiceProfile2, audioBuffer2);

        const result1 = await cache.get(text, voiceProfile1);
        const result2 = await cache.get(text, voiceProfile2);

        expect(result1?.data.equals(audioBuffer1.data)).toBe(true);
        expect(result2?.data.equals(audioBuffer2.data)).toBe(true);
      } finally {
        cleanupTempCache(cacheDir);
      }
    });

    test('should handle cache miss for stale entries', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        const cache = new AudioCache(cacheDir, 100);
        await cache.initialize();

        const text = 'test text';
        const voiceProfile = createTestVoiceProfile();
        const audioBuffer = createTestAudioBuffer();

        await cache.set(text, voiceProfile, audioBuffer);

        // Manually delete the audio file to simulate stale entry
        const key = cache.generateCacheKey(text, voiceProfile);
        const audioPath = path.join(cacheDir, `${key}.mp3`);
        fs.unlinkSync(audioPath);

        // Should return null and clean up stale entry
        const result = await cache.get(text, voiceProfile);
        expect(result).toBeNull();

        // Stats should reflect cleanup
        const stats = cache.getStats();
        expect(stats.entryCount).toBe(0);
      } finally {
        cleanupTempCache(cacheDir);
      }
    });
  });

  describe('LRU eviction when size limit exceeded', () => {
    test('should evict oldest entries when cache exceeds size limit', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        // Create cache with 5KB limit
        const cache = new AudioCache(cacheDir, 5 / 1024); // 5KB in MB
        await cache.initialize();

        const voiceProfile = createTestVoiceProfile();

        // Add 3 entries of 2KB each (total 6KB, exceeds 5KB limit)
        const audioBuffer1 = createTestAudioBuffer(2000);
        const audioBuffer2 = createTestAudioBuffer(2000);
        const audioBuffer3 = createTestAudioBuffer(2000);

        await cache.set('text 1', voiceProfile, audioBuffer1);
        await new Promise(resolve => setTimeout(resolve, 10)); // Ensure different timestamps
        
        await cache.set('text 2', voiceProfile, audioBuffer2);
        await new Promise(resolve => setTimeout(resolve, 10));
        
        await cache.set('text 3', voiceProfile, audioBuffer3);

        // First entry should be evicted
        const result1 = await cache.get('text 1', voiceProfile);
        expect(result1).toBeNull();

        // Second and third entries should still be cached
        const result2 = await cache.get('text 2', voiceProfile);
        const result3 = await cache.get('text 3', voiceProfile);
        expect(result2).not.toBeNull();
        expect(result3).not.toBeNull();

        // Cache size should be under limit
        const stats = cache.getStats();
        expect(stats.totalSize).toBeLessThanOrEqual(5 * 1024);
      } finally {
        cleanupTempCache(cacheDir);
      }
    });

    test('should evict based on access time, not creation time', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        // Create cache with 4.5KB limit
        const cache = new AudioCache(cacheDir, 4.5 / 1024);
        await cache.initialize();

        const voiceProfile = createTestVoiceProfile();
        const audioBuffer = createTestAudioBuffer(2000);

        // Add 2 entries (4KB total, under limit)
        await cache.set('text 1', voiceProfile, audioBuffer);
        await new Promise(resolve => setTimeout(resolve, 10));
        
        await cache.set('text 2', voiceProfile, audioBuffer);
        await new Promise(resolve => setTimeout(resolve, 10));

        // Access first entry to update its access time
        await cache.get('text 1', voiceProfile);
        await new Promise(resolve => setTimeout(resolve, 10));

        // Add third entry (2KB), should evict text 2 (oldest access time)
        await cache.set('text 3', voiceProfile, audioBuffer);

        const result1 = await cache.get('text 1', voiceProfile);
        const result2 = await cache.get('text 2', voiceProfile);
        const result3 = await cache.get('text 3', voiceProfile);

        expect(result1).not.toBeNull(); // Recently accessed, should remain
        expect(result2).toBeNull(); // Oldest access time, evicted
        expect(result3).not.toBeNull(); // Just added
      } finally {
        cleanupTempCache(cacheDir);
      }
    });

    test('should evict multiple entries if needed', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        // Create cache with 3.5KB limit
        const cache = new AudioCache(cacheDir, 3.5 / 1024);
        await cache.initialize();

        const voiceProfile = createTestVoiceProfile();

        // Add 3 entries of 1KB each (3KB total)
        await cache.set('text 1', voiceProfile, createTestAudioBuffer(1000));
        await new Promise(resolve => setTimeout(resolve, 10));
        
        await cache.set('text 2', voiceProfile, createTestAudioBuffer(1000));
        await new Promise(resolve => setTimeout(resolve, 10));
        
        await cache.set('text 3', voiceProfile, createTestAudioBuffer(1000));
        await new Promise(resolve => setTimeout(resolve, 10));

        // Add large entry (2KB), should evict first two entries to make room
        await cache.set('text 4', voiceProfile, createTestAudioBuffer(2000));

        const result1 = await cache.get('text 1', voiceProfile);
        const result2 = await cache.get('text 2', voiceProfile);
        const result3 = await cache.get('text 3', voiceProfile);
        const result4 = await cache.get('text 4', voiceProfile);

        expect(result1).toBeNull(); // Evicted
        expect(result2).toBeNull(); // Evicted
        expect(result3).not.toBeNull(); // Kept
        expect(result4).not.toBeNull(); // Just added
      } finally {
        cleanupTempCache(cacheDir);
      }
    });
  });

  describe('Cache persistence across application restarts', () => {
    test('should persist cache entries across instances', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        const text = 'test text';
        const voiceProfile = createTestVoiceProfile();
        const audioBuffer = createTestAudioBuffer();

        // First instance
        const cache1 = new AudioCache(cacheDir, 100);
        await cache1.initialize();
        await cache1.set(text, voiceProfile, audioBuffer);

        // Second instance (simulating restart)
        const cache2 = new AudioCache(cacheDir, 100);
        await cache2.initialize();
        
        const result = await cache2.get(text, voiceProfile);
        expect(result).not.toBeNull();
        expect(result?.data.equals(audioBuffer.data)).toBe(true);
      } finally {
        cleanupTempCache(cacheDir);
      }
    });

    test('should persist cache statistics across instances', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        const voiceProfile = createTestVoiceProfile();

        // First instance - add multiple entries
        const cache1 = new AudioCache(cacheDir, 100);
        await cache1.initialize();
        await cache1.set('text 1', voiceProfile, createTestAudioBuffer(1000));
        await cache1.set('text 2', voiceProfile, createTestAudioBuffer(2000));
        await cache1.set('text 3', voiceProfile, createTestAudioBuffer(1500));

        const stats1 = cache1.getStats();

        // Second instance
        const cache2 = new AudioCache(cacheDir, 100);
        await cache2.initialize();
        
        const stats2 = cache2.getStats();
        
        expect(stats2.entryCount).toBe(stats1.entryCount);
        expect(stats2.totalSize).toBe(stats1.totalSize);
      } finally {
        cleanupTempCache(cacheDir);
      }
    });

    test('should handle corrupt metadata gracefully', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        fs.mkdirSync(cacheDir, { recursive: true });
        
        // Write corrupt metadata
        const metadataPath = path.join(cacheDir, 'metadata.json');
        fs.writeFileSync(metadataPath, '{ invalid json }');

        const cache = new AudioCache(cacheDir, 100);
        await cache.initialize();

        // Should start with empty cache
        const stats = cache.getStats();
        expect(stats.entryCount).toBe(0);
        expect(stats.totalSize).toBe(0);
      } finally {
        cleanupTempCache(cacheDir);
      }
    });
  });

  describe('Cache operations', () => {
    test('should clear all cache entries', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        const cache = new AudioCache(cacheDir, 100);
        await cache.initialize();

        const voiceProfile = createTestVoiceProfile();

        // Add multiple entries
        await cache.set('text 1', voiceProfile, createTestAudioBuffer());
        await cache.set('text 2', voiceProfile, createTestAudioBuffer());
        await cache.set('text 3', voiceProfile, createTestAudioBuffer());

        let stats = cache.getStats();
        expect(stats.entryCount).toBe(3);

        // Clear cache
        await cache.clear();

        stats = cache.getStats();
        expect(stats.entryCount).toBe(0);
        expect(stats.totalSize).toBe(0);

        // Verify entries are gone
        const result = await cache.get('text 1', voiceProfile);
        expect(result).toBeNull();
      } finally {
        cleanupTempCache(cacheDir);
      }
    });

    test('should update existing entry when setting same key', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        const cache = new AudioCache(cacheDir, 100);
        await cache.initialize();

        const text = 'test text';
        const voiceProfile = createTestVoiceProfile();
        const audioBuffer1 = createTestAudioBuffer(1000);
        const audioBuffer2 = createTestAudioBuffer(2000);

        // Set first audio
        await cache.set(text, voiceProfile, audioBuffer1);
        
        let stats = cache.getStats();
        expect(stats.entryCount).toBe(1);
        expect(stats.totalSize).toBe(1000);

        // Update with second audio
        await cache.set(text, voiceProfile, audioBuffer2);
        
        stats = cache.getStats();
        expect(stats.entryCount).toBe(1); // Still one entry
        expect(stats.totalSize).toBe(2000); // Size updated

        // Should retrieve second audio
        const result = await cache.get(text, voiceProfile);
        expect(result?.data.equals(audioBuffer2.data)).toBe(true);
      } finally {
        cleanupTempCache(cacheDir);
      }
    });

    test('should provide accurate cache statistics', async () => {
      const cacheDir = createTempCacheDir();
      
      try {
        const cache = new AudioCache(cacheDir, 100);
        await cache.initialize();

        const voiceProfile = createTestVoiceProfile();

        let stats = cache.getStats();
        expect(stats.entryCount).toBe(0);
        expect(stats.totalSize).toBe(0);
        expect(stats.maxSize).toBe(100 * 1024 * 1024);

        await cache.set('text 1', voiceProfile, createTestAudioBuffer(1000));
        stats = cache.getStats();
        expect(stats.entryCount).toBe(1);
        expect(stats.totalSize).toBe(1000);

        await cache.set('text 2', voiceProfile, createTestAudioBuffer(2000));
        stats = cache.getStats();
        expect(stats.entryCount).toBe(2);
        expect(stats.totalSize).toBe(3000);
      } finally {
        cleanupTempCache(cacheDir);
      }
    });
  });

  describe('Cache key generation', () => {
    test('should generate consistent keys for same input', () => {
      const cache = new AudioCache();
      
      const text = 'test text';
      const voiceProfile = createTestVoiceProfile();

      const key1 = cache.generateCacheKey(text, voiceProfile);
      const key2 = cache.generateCacheKey(text, voiceProfile);

      expect(key1).toBe(key2);
    });

    test('should generate different keys for different text', () => {
      const cache = new AudioCache();
      
      const voiceProfile = createTestVoiceProfile();

      const key1 = cache.generateCacheKey('text 1', voiceProfile);
      const key2 = cache.generateCacheKey('text 2', voiceProfile);

      expect(key1).not.toBe(key2);
    });

    test('should generate different keys for different voice parameters', () => {
      const cache = new AudioCache();
      
      const text = 'same text';
      const voiceProfile1 = createTestVoiceProfile({ rate: 1.0 });
      const voiceProfile2 = createTestVoiceProfile({ rate: 1.5 });

      const key1 = cache.generateCacheKey(text, voiceProfile1);
      const key2 = cache.generateCacheKey(text, voiceProfile2);

      expect(key1).not.toBe(key2);
    });
  });
});
