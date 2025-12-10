import { ScriptManager, ScriptError } from '../src/main/script/ScriptManager';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

describe('ScriptManager Unit Tests', () => {
  let scriptManager: ScriptManager;
  let tempDir: string;

  beforeEach(async () => {
    scriptManager = new ScriptManager();
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'script-unit-test-'));
  });

  afterEach(async () => {
    // Clean up temp directory
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('File Loading', () => {
    it('should load a valid UTF-8 text file', async () => {
      const content = 'Hello, world!\nThis is a test.';
      const filePath = path.join(tempDir, 'test.txt');
      await fs.writeFile(filePath, content, 'utf-8');

      const script = await scriptManager.loadScript(filePath);

      expect(script.content).toBe(content);
      expect(script.filePath).toBe(filePath);
      expect(script.blocks.length).toBeGreaterThan(0);
      expect(script.currentBlockIndex).toBe(0);
    });

    it('should handle files with various encodings (UTF-8)', async () => {
      const content = 'Hello 世界 🌍 Привет';
      const filePath = path.join(tempDir, 'unicode.txt');
      await fs.writeFile(filePath, content, 'utf-8');

      const script = await scriptManager.loadScript(filePath);

      expect(script.content).toBe(content);
    });

    it('should throw FILE_NOT_FOUND error for non-existent file', async () => {
      const filePath = path.join(tempDir, 'nonexistent.txt');

      await expect(scriptManager.loadScript(filePath)).rejects.toThrow(ScriptError);
      await expect(scriptManager.loadScript(filePath)).rejects.toMatchObject({
        code: 'FILE_NOT_FOUND'
      });
    });

    it('should throw FILE_TOO_LARGE error for files over 100KB', async () => {
      const content = 'a'.repeat(101 * 1024); // 101KB
      const filePath = path.join(tempDir, 'large.txt');
      await fs.writeFile(filePath, content, 'utf-8');

      await expect(scriptManager.loadScript(filePath)).rejects.toThrow(ScriptError);
      await expect(scriptManager.loadScript(filePath)).rejects.toMatchObject({
        code: 'FILE_TOO_LARGE'
      });
    });

    it('should successfully load file at exactly 100KB', async () => {
      const content = 'a'.repeat(100 * 1024); // Exactly 100KB
      const filePath = path.join(tempDir, 'exact.txt');
      await fs.writeFile(filePath, content, 'utf-8');

      const script = await scriptManager.loadScript(filePath);

      expect(script.content).toBe(content);
    });
  });

  describe('Script Segmentation', () => {
    it('should segment script with default double newline delimiter', () => {
      const content = 'Block 1\n\nBlock 2\n\nBlock 3';
      const blocks = scriptManager.segmentScript(content);

      expect(blocks).toHaveLength(3);
      expect(blocks[0].text).toBe('Block 1');
      expect(blocks[1].text).toBe('Block 2');
      expect(blocks[2].text).toBe('Block 3');
    });

    it('should segment script with custom delimiter', () => {
      const content = 'Block 1---Block 2---Block 3';
      const blocks = scriptManager.segmentScript(content, '---');

      expect(blocks).toHaveLength(3);
      expect(blocks[0].text).toBe('Block 1');
      expect(blocks[1].text).toBe('Block 2');
      expect(blocks[2].text).toBe('Block 3');
    });

    it('should handle empty content', () => {
      const blocks = scriptManager.segmentScript('');

      expect(blocks).toEqual([]);
    });

    it('should handle single block with no delimiters', () => {
      const content = 'Single block of text';
      const blocks = scriptManager.segmentScript(content);

      expect(blocks).toHaveLength(1);
      expect(blocks[0].text).toBe(content);
    });

    it('should filter out empty blocks', () => {
      const content = 'Block 1\n\n\n\nBlock 2';
      const blocks = scriptManager.segmentScript(content);

      expect(blocks).toHaveLength(2);
      expect(blocks[0].text).toBe('Block 1');
      expect(blocks[1].text).toBe('Block 2');
    });

    it('should assign correct line numbers to blocks', () => {
      const content = 'Line 1\nLine 2\n\nLine 4\nLine 5';
      const blocks = scriptManager.segmentScript(content);

      expect(blocks).toHaveLength(2);
      expect(blocks[0].startLine).toBe(0);
      expect(blocks[0].endLine).toBe(1);
      expect(blocks[1].startLine).toBe(3);
      expect(blocks[1].endLine).toBe(4);
    });

    it('should assign unique IDs to each block', () => {
      const content = 'Block 1\n\nBlock 2\n\nBlock 3';
      const blocks = scriptManager.segmentScript(content);

      const ids = blocks.map(b => b.id);
      const uniqueIds = new Set(ids);

      expect(uniqueIds.size).toBe(blocks.length);
    });
  });

  describe('Script Navigation', () => {
    let script: any;

    beforeEach(() => {
      const content = 'Block 1\n\nBlock 2\n\nBlock 3';
      const blocks = scriptManager.segmentScript(content);
      script = {
        filePath: '/test/script.txt',
        content,
        blocks,
        currentBlockIndex: 0
      };
    });

    it('should navigate to specific block by index', () => {
      const block = scriptManager.navigateToBlock(script, 1);

      expect(block.text).toBe('Block 2');
      expect(script.currentBlockIndex).toBe(1);
    });

    it('should navigate to first block', () => {
      script.currentBlockIndex = 2;
      const block = scriptManager.navigateToBlock(script, 0);

      expect(block.text).toBe('Block 1');
      expect(script.currentBlockIndex).toBe(0);
    });

    it('should navigate to last block', () => {
      const block = scriptManager.navigateToBlock(script, 2);

      expect(block.text).toBe('Block 3');
      expect(script.currentBlockIndex).toBe(2);
    });

    it('should throw error for negative index', () => {
      expect(() => scriptManager.navigateToBlock(script, -1)).toThrow(ScriptError);
      try {
        scriptManager.navigateToBlock(script, -1);
        fail('Should have thrown error');
      } catch (error: any) {
        expect(error.code).toBe('INDEX_OUT_OF_BOUNDS');
      }
    });

    it('should throw error for index beyond array length', () => {
      expect(() => scriptManager.navigateToBlock(script, 3)).toThrow(ScriptError);
      try {
        scriptManager.navigateToBlock(script, 3);
        fail('Should have thrown error');
      } catch (error: any) {
        expect(error.code).toBe('INDEX_OUT_OF_BOUNDS');
      }
    });

    it('should navigate to next block', () => {
      const nextBlock = scriptManager.nextBlock(script);

      expect(nextBlock).not.toBeNull();
      expect(nextBlock?.text).toBe('Block 2');
      expect(script.currentBlockIndex).toBe(1);
    });

    it('should return null when at last block and calling next', () => {
      script.currentBlockIndex = 2;
      const nextBlock = scriptManager.nextBlock(script);

      expect(nextBlock).toBeNull();
      expect(script.currentBlockIndex).toBe(2); // Should stay at last block
    });

    it('should navigate to previous block', () => {
      script.currentBlockIndex = 2;
      const prevBlock = scriptManager.previousBlock(script);

      expect(prevBlock).not.toBeNull();
      expect(prevBlock?.text).toBe('Block 2');
      expect(script.currentBlockIndex).toBe(1);
    });

    it('should return null when at first block and calling previous', () => {
      const prevBlock = scriptManager.previousBlock(script);

      expect(prevBlock).toBeNull();
      expect(script.currentBlockIndex).toBe(0); // Should stay at first block
    });

    it('should get current block', () => {
      const currentBlock = scriptManager.getCurrentBlock(script);

      expect(currentBlock).not.toBeNull();
      expect(currentBlock?.text).toBe('Block 1');
    });

    it('should return null for current block when no blocks exist', () => {
      script.blocks = [];
      const currentBlock = scriptManager.getCurrentBlock(script);

      expect(currentBlock).toBeNull();
    });
  });

  describe('Script Saving', () => {
    it('should save script to file', async () => {
      const content = 'Test content\n\nSecond block';
      const filePath = path.join(tempDir, 'save-test.txt');
      const script = {
        filePath,
        content,
        blocks: scriptManager.segmentScript(content),
        currentBlockIndex: 0
      };

      await scriptManager.saveScript(script, filePath);

      const savedContent = await fs.readFile(filePath, 'utf-8');
      expect(savedContent).toBe(content);
    });

    it('should create directory if it does not exist', async () => {
      const content = 'Test content';
      const subDir = path.join(tempDir, 'subdir', 'nested');
      const filePath = path.join(subDir, 'test.txt');
      const script = {
        filePath,
        content,
        blocks: scriptManager.segmentScript(content),
        currentBlockIndex: 0
      };

      await scriptManager.saveScript(script, filePath);

      const savedContent = await fs.readFile(filePath, 'utf-8');
      expect(savedContent).toBe(content);
    });

    it('should overwrite existing file', async () => {
      const filePath = path.join(tempDir, 'overwrite.txt');
      await fs.writeFile(filePath, 'Old content', 'utf-8');

      const newContent = 'New content';
      const script = {
        filePath,
        content: newContent,
        blocks: scriptManager.segmentScript(newContent),
        currentBlockIndex: 0
      };

      await scriptManager.saveScript(script, filePath);

      const savedContent = await fs.readFile(filePath, 'utf-8');
      expect(savedContent).toBe(newContent);
    });

    it('should handle Unicode content in save', async () => {
      const content = 'Hello 世界 🌍 Привет';
      const filePath = path.join(tempDir, 'unicode-save.txt');
      const script = {
        filePath,
        content,
        blocks: scriptManager.segmentScript(content),
        currentBlockIndex: 0
      };

      await scriptManager.saveScript(script, filePath);

      const savedContent = await fs.readFile(filePath, 'utf-8');
      expect(savedContent).toBe(content);
    });
  });
});
