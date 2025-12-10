import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';
import { Script, ScriptBlock } from '../../shared/types';
import { getErrorLogger, ErrorLogger } from '../../shared/errorLogger';

/**
 * Maximum file size for script files (100KB)
 */
const MAX_FILE_SIZE = 100 * 1024; // 100KB in bytes

/**
 * Default delimiter for script segmentation
 */
const DEFAULT_DELIMITER = '\n\n';

/**
 * Generate a UUID v4
 */
function generateUUID(): string {
  return crypto.randomUUID();
}

/**
 * Error types for script operations
 */
export class ScriptError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'ScriptError';
  }
}

/**
 * ScriptManager handles script file operations, segmentation, and navigation
 */
export class ScriptManager {
  private errorLogger: ErrorLogger;

  constructor() {
    this.errorLogger = getErrorLogger();
  }
  /**
   * Load a script from a file
   * @param filePath Path to the script file
   * @returns Promise resolving to a Script object
   * @throws ScriptError if file cannot be loaded
   */
  async loadScript(filePath: string): Promise<Script> {
    try {
      this.errorLogger.info('ScriptManager', 'Loading script', { filePath });
      
      // Check if file exists and get stats
      const stats = await fs.stat(filePath);
      
      // Validate file size
      if (stats.size > MAX_FILE_SIZE) {
        const error = new ScriptError(
          `File size (${stats.size} bytes) exceeds maximum allowed size (${MAX_FILE_SIZE} bytes)`,
          'FILE_TOO_LARGE'
        );
        this.errorLogger.error('ScriptManager', 'File too large', error, { 
          filePath, 
          size: stats.size, 
          maxSize: MAX_FILE_SIZE 
        });
        throw error;
      }

      // Read file content as UTF-8
      const content = await fs.readFile(filePath, 'utf-8');

      // Segment the script into blocks
      const blocks = this.segmentScript(content);

      this.errorLogger.info('ScriptManager', 'Script loaded successfully', { 
        filePath, 
        blockCount: blocks.length,
        contentLength: content.length
      });

      return {
        filePath,
        content,
        blocks,
        currentBlockIndex: 0
      };
    } catch (error: any) {
      if (error instanceof ScriptError) {
        throw error;
      }
      
      // Handle file system errors
      if (error.code === 'ENOENT') {
        const scriptError = new ScriptError(
          `File not found: ${filePath}`,
          'FILE_NOT_FOUND'
        );
        this.errorLogger.error('ScriptManager', 'File not found', scriptError, { filePath });
        throw scriptError;
      } else if (error.code === 'EACCES') {
        const scriptError = new ScriptError(
          `Permission denied: ${filePath}`,
          'PERMISSION_DENIED'
        );
        this.errorLogger.error('ScriptManager', 'Permission denied', scriptError, { filePath });
        throw scriptError;
      } else {
        const scriptError = new ScriptError(
          `Failed to load script: ${error.message}`,
          'LOAD_ERROR'
        );
        this.errorLogger.error('ScriptManager', 'Load error', scriptError, { filePath });
        throw scriptError;
      }
    }
  }

  /**
   * Save a script to a file with atomic write operation
   * @param script Script object to save
   * @param filePath Path where to save the script
   * @throws ScriptError if file cannot be saved
   */
  async saveScript(script: Script, filePath: string): Promise<void> {
    try {
      this.errorLogger.info('ScriptManager', 'Saving script', { filePath });
      
      // Use atomic write: write to temp file, then rename
      const tempPath = `${filePath}.tmp`;
      const dir = path.dirname(filePath);

      // Ensure directory exists
      await fs.mkdir(dir, { recursive: true });

      // Write to temporary file
      await fs.writeFile(tempPath, script.content, 'utf-8');

      // Atomic rename
      await fs.rename(tempPath, filePath);
      
      this.errorLogger.info('ScriptManager', 'Script saved successfully', { 
        filePath,
        contentLength: script.content.length
      });
    } catch (error: any) {
      // Handle file system errors
      if (error.code === 'EACCES') {
        const scriptError = new ScriptError(
          `Permission denied: ${filePath}`,
          'PERMISSION_DENIED'
        );
        this.errorLogger.error('ScriptManager', 'Permission denied', scriptError, { filePath });
        throw scriptError;
      } else if (error.code === 'ENOSPC') {
        const scriptError = new ScriptError(
          `No space left on device: ${filePath}`,
          'NO_SPACE'
        );
        this.errorLogger.error('ScriptManager', 'No space left', scriptError, { filePath });
        throw scriptError;
      } else {
        const scriptError = new ScriptError(
          `Failed to save script: ${error.message}`,
          'SAVE_ERROR'
        );
        this.errorLogger.error('ScriptManager', 'Save error', scriptError, { filePath });
        throw scriptError;
      }
    }
  }

  /**
   * Segment a script into blocks based on delimiter
   * @param content Script content to segment
   * @param delimiter Delimiter to use for segmentation (default: double newline)
   * @returns Array of ScriptBlock objects
   */
  segmentScript(content: string, delimiter: string = DEFAULT_DELIMITER): ScriptBlock[] {
    // Handle empty content
    if (!content || content.trim().length === 0) {
      return [];
    }

    // Split content by delimiter
    const segments = content.split(delimiter);
    const blocks: ScriptBlock[] = [];
    let currentLine = 0;

    for (const segment of segments) {
      // Skip empty segments
      if (segment.trim().length === 0) {
        // Count lines in empty segment for accurate line tracking
        currentLine += segment.split('\n').length - 1;
        continue;
      }

      const lines = segment.split('\n');
      const startLine = currentLine;
      const endLine = currentLine + lines.length - 1;

      blocks.push({
        id: generateUUID(),
        text: segment,
        startLine,
        endLine
      });

      currentLine = endLine + 1;
      
      // Account for delimiter lines
      if (delimiter === '\n\n') {
        currentLine += 1; // One extra line for the delimiter
      }
    }

    // If no blocks were created (all empty), return single block with original content
    if (blocks.length === 0 && content.length > 0) {
      blocks.push({
        id: generateUUID(),
        text: content,
        startLine: 0,
        endLine: content.split('\n').length - 1
      });
    }

    return blocks;
  }

  /**
   * Navigate to a specific block by index
   * @param script Script object
   * @param index Block index to navigate to
   * @returns The ScriptBlock at the specified index
   * @throws ScriptError if index is out of bounds
   */
  navigateToBlock(script: Script, index: number): ScriptBlock {
    if (index < 0 || index >= script.blocks.length) {
      throw new ScriptError(
        `Block index ${index} is out of bounds (0-${script.blocks.length - 1})`,
        'INDEX_OUT_OF_BOUNDS'
      );
    }

    script.currentBlockIndex = index;
    return script.blocks[index];
  }

  /**
   * Navigate to the next block
   * @param script Script object
   * @returns The next ScriptBlock, or null if at the end
   */
  nextBlock(script: Script): ScriptBlock | null {
    if (script.currentBlockIndex >= script.blocks.length - 1) {
      return null;
    }

    script.currentBlockIndex++;
    return script.blocks[script.currentBlockIndex];
  }

  /**
   * Navigate to the previous block
   * @param script Script object
   * @returns The previous ScriptBlock, or null if at the beginning
   */
  previousBlock(script: Script): ScriptBlock | null {
    if (script.currentBlockIndex <= 0) {
      return null;
    }

    script.currentBlockIndex--;
    return script.blocks[script.currentBlockIndex];
  }

  /**
   * Get the current block
   * @param script Script object
   * @returns The current ScriptBlock, or null if no blocks exist
   */
  getCurrentBlock(script: Script): ScriptBlock | null {
    if (script.blocks.length === 0) {
      return null;
    }

    return script.blocks[script.currentBlockIndex];
  }
}
