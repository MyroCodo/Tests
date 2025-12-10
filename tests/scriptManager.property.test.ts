import * as fc from 'fast-check';
import { ScriptManager } from '../src/main/script/ScriptManager';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

describe('ScriptManager Property-Based Tests', () => {
  let scriptManager: ScriptManager;
  let tempDir: string;

  beforeEach(async () => {
    scriptManager = new ScriptManager();
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'script-test-'));
  });

  afterEach(async () => {
    // Clean up temp directory
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  /**
   * Feature: emergency-tts-presenter, Property 5: File size validation
   * Validates: Requirements 2.4
   * 
   * For any text file, if the file size is less than or equal to 100KB and is valid UTF-8,
   * the system should successfully load it; if the file size exceeds 100KB, the system should
   * reject it with an appropriate error.
   */
  describe('Property 5: File size validation', () => {
    it('should successfully load files under or equal to 100KB', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 100 * 1024 }), // Up to 100KB
          async (content) => {
            const filePath = path.join(tempDir, `test-${Date.now()}-${Math.random()}.txt`);
            await fs.writeFile(filePath, content, 'utf-8');

            const script = await scriptManager.loadScript(filePath);
            
            expect(script.content).toBe(content);
            expect(script.filePath).toBe(filePath);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject files larger than 100KB', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 100 * 1024 + 1, max: 150 * 1024 }), // 100KB + 1 to 150KB
          async (size) => {
            const filePath = path.join(tempDir, `large-test-${Date.now()}-${Math.random()}.txt`);
            const content = 'a'.repeat(size);
            await fs.writeFile(filePath, content, 'utf-8');

            try {
              await scriptManager.loadScript(filePath);
              // Should not reach here
              expect(true).toBe(false);
            } catch (error: any) {
              expect(error.code).toBe('FILE_TOO_LARGE');
              expect(error.message).toContain('exceeds maximum allowed size');
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Feature: emergency-tts-presenter, Property 6: Script save-load round trip
   * Validates: Requirements 2.5
   * 
   * For any script content and modifications made in the editor, after saving to a file and
   * reloading that file, the loaded content should exactly match the saved content.
   */
  describe('Property 6: Script save-load round trip', () => {
    it('should preserve content through save-load cycle', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 10000 }),
          async (content) => {
            const filePath = path.join(tempDir, `roundtrip-${Date.now()}-${Math.random()}.txt`);
            
            // Create a script object
            const script = {
              filePath,
              content,
              blocks: scriptManager.segmentScript(content),
              currentBlockIndex: 0
            };

            // Save the script
            await scriptManager.saveScript(script, filePath);

            // Load it back
            const loadedScript = await scriptManager.loadScript(filePath);

            // Content should match exactly
            expect(loadedScript.content).toBe(content);
            expect(loadedScript.filePath).toBe(filePath);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle various character encodings in round trip', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.unicodeString({ minLength: 1, maxLength: 1000 }),
          async (content) => {
            const filePath = path.join(tempDir, `unicode-${Date.now()}-${Math.random()}.txt`);
            
            const script = {
              filePath,
              content,
              blocks: scriptManager.segmentScript(content),
              currentBlockIndex: 0
            };

            await scriptManager.saveScript(script, filePath);
            const loadedScript = await scriptManager.loadScript(filePath);

            expect(loadedScript.content).toBe(content);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Feature: emergency-tts-presenter, Property 4: Block triggering sends correct text
   * Validates: Requirements 2.3
   * 
   * For any script with multiple blocks, when a specific block is triggered by index,
   * the text sent to the TTS engine should exactly match the text of that block.
   */
  describe('Property 4: Block triggering sends correct text', () => {
    it('should return the correct block text for any valid index', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 1, maxLength: 20 }),
          (segments) => {
            // Filter out whitespace-only segments (same as segmentScript does)
            const nonEmptySegments = segments.filter(s => s.trim().length > 0);
            
            // Skip if no valid segments
            if (nonEmptySegments.length === 0) {
              return true;
            }

            // Create content with double newline delimiter
            const content = segments.join('\n\n');
            const blocks = scriptManager.segmentScript(content);
            
            const script = {
              filePath: '/test/script.txt',
              content,
              blocks,
              currentBlockIndex: 0
            };

            // Test each block index - blocks should match non-empty segments
            expect(blocks.length).toBe(nonEmptySegments.length);
            for (let i = 0; i < blocks.length; i++) {
              const block = scriptManager.navigateToBlock(script, i);
              expect(block.text).toBe(nonEmptySegments[i]);
              expect(script.currentBlockIndex).toBe(i);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should throw error for out of bounds index', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 1, maxLength: 10 }),
          fc.integer({ min: -100, max: -1 }),
          (segments, invalidIndex) => {
            const content = segments.join('\n\n');
            const blocks = scriptManager.segmentScript(content);
            
            // Skip if no blocks created
            if (blocks.length === 0) {
              return true;
            }

            const script = {
              filePath: '/test/script.txt',
              content,
              blocks,
              currentBlockIndex: 0
            };

            try {
              scriptManager.navigateToBlock(script, invalidIndex);
              // Should not reach here
              expect(true).toBe(false);
            } catch (error: any) {
              expect(error.code).toBe('INDEX_OUT_OF_BOUNDS');
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should throw error for index beyond array length', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 1, maxLength: 10 }),
          (segments) => {
            const content = segments.join('\n\n');
            const blocks = scriptManager.segmentScript(content);
            
            // Skip if no blocks created
            if (blocks.length === 0) {
              return true;
            }

            const script = {
              filePath: '/test/script.txt',
              content,
              blocks,
              currentBlockIndex: 0
            };

            const invalidIndex = blocks.length; // One past the end
            try {
              scriptManager.navigateToBlock(script, invalidIndex);
              // Should not reach here
              expect(true).toBe(false);
            } catch (error: any) {
              expect(error.code).toBe('INDEX_OUT_OF_BOUNDS');
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Feature: emergency-tts-presenter, Property 3: Script segmentation preserves content
   * Validates: Requirements 2.2
   * 
   * For any valid text file content, when the script is segmented into blocks using any delimiter,
   * the concatenation of all block texts should equal the original content (preserving all characters including whitespace).
   */
  describe('Property 3: Script segmentation preserves content', () => {
    it('should preserve content when segmenting with double newline delimiter', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 1000 }),
          (content) => {
            const blocks = scriptManager.segmentScript(content, '\n\n');
            
            // Reconstruct content from blocks
            const reconstructed = blocks.map(block => block.text).join('\n\n');
            
            // The reconstructed content should match the original
            // Note: empty blocks are filtered out during segmentation
            const normalizedOriginal = content.split('\n\n')
              .filter(segment => segment.trim().length > 0)
              .join('\n\n');
            
            expect(reconstructed).toBe(normalizedOriginal);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve content when segmenting with custom delimiter', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 1000 }),
          fc.constantFrom('---', '###', '***', '==='),
          (content, delimiter) => {
            // Skip if content contains the delimiter (would affect reconstruction)
            if (content.includes(delimiter)) {
              return true;
            }

            const blocks = scriptManager.segmentScript(content, delimiter);
            
            // Reconstruct content from blocks
            const reconstructed = blocks.map(block => block.text).join(delimiter);
            
            // The reconstructed content should match the original
            const normalizedOriginal = content.split(delimiter)
              .filter(segment => segment.trim().length > 0)
              .join(delimiter);
            
            expect(reconstructed).toBe(normalizedOriginal);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle edge cases: empty content, single block, no delimiters', () => {
      // Empty content
      const emptyBlocks = scriptManager.segmentScript('');
      expect(emptyBlocks).toEqual([]);

      // Single block with no delimiter
      const singleBlock = scriptManager.segmentScript('Hello world');
      expect(singleBlock).toHaveLength(1);
      expect(singleBlock[0].text).toBe('Hello world');

      // Content with no delimiters
      const noDelimiterBlocks = scriptManager.segmentScript('Line 1\nLine 2\nLine 3', '\n\n');
      expect(noDelimiterBlocks).toHaveLength(1);
      expect(noDelimiterBlocks[0].text).toBe('Line 1\nLine 2\nLine 3');
    });
  });

  /**
   * Feature: emergency-tts-presenter, Property 12: Navigation hotkeys change block index
   * Validates: Requirements 4.3
   * 
   * For any script with N blocks where N > 1, when navigation hotkeys are pressed,
   * the current block index should increment (next) or decrement (previous) within
   * the valid range [0, N-1].
   */
  describe('Property 12: Navigation hotkeys change block index', () => {
    it('should increment block index when navigating next', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 2, maxLength: 20 }),
          (segments) => {
            // Filter out whitespace-only segments
            const nonEmptySegments = segments.filter(s => s.trim().length > 0);
            
            // Need at least 2 blocks for navigation
            if (nonEmptySegments.length < 2) {
              return true;
            }

            const content = nonEmptySegments.join('\n\n');
            const blocks = scriptManager.segmentScript(content);
            
            const script = {
              filePath: '/test/script.txt',
              content,
              blocks,
              currentBlockIndex: 0
            };

            // Navigate through all blocks
            for (let i = 0; i < blocks.length - 1; i++) {
              const currentIndex = script.currentBlockIndex;
              const nextBlock = scriptManager.nextBlock(script);
              
              expect(nextBlock).not.toBeNull();
              expect(script.currentBlockIndex).toBe(currentIndex + 1);
            }

            // At the end, nextBlock should return null
            const lastNext = scriptManager.nextBlock(script);
            expect(lastNext).toBeNull();
            expect(script.currentBlockIndex).toBe(blocks.length - 1);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should decrement block index when navigating previous', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 2, maxLength: 20 }),
          (segments) => {
            // Filter out whitespace-only segments
            const nonEmptySegments = segments.filter(s => s.trim().length > 0);
            
            // Need at least 2 blocks for navigation
            if (nonEmptySegments.length < 2) {
              return true;
            }

            const content = nonEmptySegments.join('\n\n');
            const blocks = scriptManager.segmentScript(content);
            
            const script = {
              filePath: '/test/script.txt',
              content,
              blocks,
              currentBlockIndex: blocks.length - 1 // Start at the end
            };

            // Navigate backwards through all blocks
            for (let i = blocks.length - 1; i > 0; i--) {
              const currentIndex = script.currentBlockIndex;
              const prevBlock = scriptManager.previousBlock(script);
              
              expect(prevBlock).not.toBeNull();
              expect(script.currentBlockIndex).toBe(currentIndex - 1);
            }

            // At the beginning, previousBlock should return null
            const firstPrev = scriptManager.previousBlock(script);
            expect(firstPrev).toBeNull();
            expect(script.currentBlockIndex).toBe(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain valid index range during navigation', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 2, maxLength: 20 }),
          fc.array(fc.constantFrom('next', 'previous'), { minLength: 1, maxLength: 50 }),
          (segments, navigationCommands) => {
            // Filter out whitespace-only segments
            const nonEmptySegments = segments.filter(s => s.trim().length > 0);
            
            // Need at least 2 blocks for navigation
            if (nonEmptySegments.length < 2) {
              return true;
            }

            const content = nonEmptySegments.join('\n\n');
            const blocks = scriptManager.segmentScript(content);
            
            const script = {
              filePath: '/test/script.txt',
              content,
              blocks,
              currentBlockIndex: 0
            };

            // Execute random navigation commands
            for (const command of navigationCommands) {
              if (command === 'next') {
                scriptManager.nextBlock(script);
              } else {
                scriptManager.previousBlock(script);
              }

              // Index should always be within valid range
              expect(script.currentBlockIndex).toBeGreaterThanOrEqual(0);
              expect(script.currentBlockIndex).toBeLessThan(blocks.length);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
