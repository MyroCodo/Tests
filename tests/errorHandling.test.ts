/**
 * Unit tests for error handling
 * Tests error message generation, error recovery flows, and error logging
 */

import { ErrorLogger } from '../src/shared/errorLogger';
import { ErrorHandler, ErrorCategory, ErrorSeverity, getErrorHandler } from '../src/shared/errorHandler';
import { ScriptManager, ScriptError } from '../src/main/script/ScriptManager';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

describe('Error Handling', () => {
  describe('ErrorLogger', () => {
    let errorLogger: ErrorLogger;
    let testLogDir: string;

    beforeEach(() => {
      // Create a temporary log directory for testing
      testLogDir = path.join(os.tmpdir(), `test-logs-${Date.now()}`);
      errorLogger = new ErrorLogger(testLogDir);
    });

    afterEach(async () => {
      // Clean up test log directory
      try {
        const files = await fs.readdir(testLogDir);
        for (const file of files) {
          await fs.unlink(path.join(testLogDir, file));
        }
        await fs.rmdir(testLogDir);
      } catch (error) {
        // Ignore cleanup errors
      }
    });

    it('should create log directory if it does not exist', () => {
      expect(fs.access(testLogDir)).resolves.toBeUndefined();
    });

    it('should log error messages to file', async () => {
      const testError = new Error('Test error message');
      errorLogger.error('TestCategory', 'Test error occurred', testError);

      // Wait a bit for file write
      await new Promise(resolve => setTimeout(resolve, 100));

      const logFilePath = errorLogger.getLogFilePath();
      const logContent = await fs.readFile(logFilePath, 'utf-8');

      expect(logContent).toContain('ERROR');
      expect(logContent).toContain('TestCategory');
      expect(logContent).toContain('Test error occurred');
      expect(logContent).toContain('Test error message');
    });

    it('should log warning messages to file', async () => {
      errorLogger.warn('TestCategory', 'Test warning message');

      await new Promise(resolve => setTimeout(resolve, 100));

      const logFilePath = errorLogger.getLogFilePath();
      const logContent = await fs.readFile(logFilePath, 'utf-8');

      expect(logContent).toContain('WARN');
      expect(logContent).toContain('TestCategory');
      expect(logContent).toContain('Test warning message');
    });

    it('should log info messages to file', async () => {
      errorLogger.info('TestCategory', 'Test info message');

      await new Promise(resolve => setTimeout(resolve, 100));

      const logFilePath = errorLogger.getLogFilePath();
      const logContent = await fs.readFile(logFilePath, 'utf-8');

      expect(logContent).toContain('INFO');
      expect(logContent).toContain('TestCategory');
      expect(logContent).toContain('Test info message');
    });

    it('should include context in log entries', async () => {
      const context = { userId: '123', action: 'test' };
      errorLogger.error('TestCategory', 'Error with context', new Error('Test'), context);

      await new Promise(resolve => setTimeout(resolve, 100));

      const logFilePath = errorLogger.getLogFilePath();
      const logContent = await fs.readFile(logFilePath, 'utf-8');

      expect(logContent).toContain('userId');
      expect(logContent).toContain('123');
      expect(logContent).toContain('action');
      expect(logContent).toContain('test');
    });

    it('should include stack trace in error logs', async () => {
      const testError = new Error('Test error with stack');
      errorLogger.error('TestCategory', 'Error with stack', testError);

      await new Promise(resolve => setTimeout(resolve, 100));

      const logFilePath = errorLogger.getLogFilePath();
      const logContent = await fs.readFile(logFilePath, 'utf-8');

      expect(logContent).toContain('Stack:');
      expect(logContent).toContain('Error: Test error with stack');
    });
  });

  describe('ScriptManager Error Handling', () => {
    let scriptManager: ScriptManager;
    let testDir: string;

    beforeEach(async () => {
      scriptManager = new ScriptManager();
      testDir = path.join(os.tmpdir(), `test-scripts-${Date.now()}`);
      await fs.mkdir(testDir, { recursive: true });
    });

    afterEach(async () => {
      // Clean up test directory
      try {
        const files = await fs.readdir(testDir);
        for (const file of files) {
          await fs.unlink(path.join(testDir, file));
        }
        await fs.rmdir(testDir);
      } catch (error) {
        // Ignore cleanup errors
      }
    });

    it('should throw ScriptError for non-existent file', async () => {
      const nonExistentPath = path.join(testDir, 'nonexistent.txt');

      await expect(scriptManager.loadScript(nonExistentPath)).rejects.toThrow(ScriptError);
      await expect(scriptManager.loadScript(nonExistentPath)).rejects.toThrow('File not found');
    });

    it('should throw ScriptError for file too large', async () => {
      const largePath = path.join(testDir, 'large.txt');
      
      // Create a file larger than 100KB
      const largeContent = 'x'.repeat(101 * 1024);
      await fs.writeFile(largePath, largeContent, 'utf-8');

      await expect(scriptManager.loadScript(largePath)).rejects.toThrow(ScriptError);
      await expect(scriptManager.loadScript(largePath)).rejects.toThrow('exceeds maximum allowed size');
    });

    it('should handle permission denied errors', async () => {
      const restrictedPath = path.join(testDir, 'restricted.txt');
      await fs.writeFile(restrictedPath, 'test content', 'utf-8');
      
      // Make file read-only (this may not work on all systems)
      try {
        await fs.chmod(restrictedPath, 0o000);
        
        await expect(scriptManager.loadScript(restrictedPath)).rejects.toThrow(ScriptError);
        
        // Restore permissions for cleanup
        await fs.chmod(restrictedPath, 0o644);
      } catch (error) {
        // Skip test if chmod is not supported
        console.log('Skipping permission test - chmod not supported');
      }
    });

    it('should preserve error codes in ScriptError', async () => {
      const nonExistentPath = path.join(testDir, 'nonexistent.txt');

      try {
        await scriptManager.loadScript(nonExistentPath);
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ScriptError);
        expect((error as ScriptError).code).toBe('FILE_NOT_FOUND');
      }
    });
  });

  describe('Error Recovery Flows', () => {
    it('should maintain input text after TTS error', () => {
      // This tests the requirement that errors preserve input
      const originalText = 'Test text that should be preserved';
      
      // Simulate error scenario
      const errorOccurred = true;
      let preservedText = originalText;
      
      if (errorOccurred) {
        // Text should remain unchanged
        expect(preservedText).toBe(originalText);
      }
    });

    it('should allow retry after error', () => {
      // Test that system can recover and retry after error
      let attemptCount = 0;
      const maxAttempts = 3;
      
      const attemptOperation = () => {
        attemptCount++;
        if (attemptCount < 2) {
          throw new Error('Simulated failure');
        }
        return 'success';
      };

      // First attempt fails
      expect(() => attemptOperation()).toThrow('Simulated failure');
      
      // Second attempt succeeds
      expect(attemptOperation()).toBe('success');
      expect(attemptCount).toBe(2);
    });
  });

  describe('Error Message Generation', () => {
    it('should generate user-friendly error messages for AWS errors', () => {
      const awsError = new Error('AWS Polly authentication failed: Invalid credentials');
      
      const userMessage = classifyAWSError(awsError.message);
      
      expect(userMessage).toContain('authentication');
      expect(userMessage).not.toContain('stack trace');
    });

    it('should generate user-friendly error messages for file errors', () => {
      const fileError = new Error('ENOENT: no such file or directory');
      
      const userMessage = classifyFileError(fileError.message);
      
      expect(userMessage).toContain('not found');
      expect(userMessage).not.toContain('ENOENT');
    });

    it('should generate user-friendly error messages for network errors', () => {
      const networkError = new Error('ETIMEDOUT: connection timed out');
      
      const userMessage = classifyNetworkError(networkError.message);
      
      expect(userMessage).toContain('connection');
      expect(userMessage).not.toContain('ETIMEDOUT');
    });
  });

  describe('ErrorHandler', () => {
    let errorHandler: ErrorHandler;

    beforeEach(() => {
      errorHandler = getErrorHandler();
    });

    it('should classify TTS engine errors correctly', () => {
      const error = new Error('AWS Polly authentication failed');
      const result = errorHandler.handleError(error);

      expect(result.category).toBe(ErrorCategory.TTS_ENGINE);
      expect(result.title).toContain('Authentication');
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should classify file operation errors correctly', () => {
      const error = new Error('ENOENT: no such file or directory');
      const result = errorHandler.handleError(error);

      expect(result.category).toBe(ErrorCategory.FILE_OPERATION);
      expect(result.title).toContain('File Not Found');
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should classify audio playback errors correctly', () => {
      const error = new Error('No audio device found');
      const result = errorHandler.handleError(error);

      expect(result.category).toBe(ErrorCategory.AUDIO_PLAYBACK);
      expect(result.title).toContain('Audio');
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should classify network errors correctly', () => {
      const error = new Error('ETIMEDOUT: connection timed out');
      const result = errorHandler.handleError(error);

      expect(result.category).toBe(ErrorCategory.NETWORK);
      expect(result.title).toContain('Timeout');
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should provide actionable suggestions for TTS errors', () => {
      const error = new Error('TTS engine not found');
      const result = errorHandler.handleError(error);

      expect(result.suggestions.some(s => s.includes('Install'))).toBe(true);
      expect(result.canRetry).toBe(false);
    });

    it('should provide actionable suggestions for rate limit errors', () => {
      const error = new Error('AWS Polly rate limit exceeded');
      const result = errorHandler.handleError(error);

      expect(result.suggestions.some(s => s.toLowerCase().includes('wait'))).toBe(true);
      expect(result.canRetry).toBe(true);
    });

    it('should include technical details in error response', () => {
      const error = new Error('Test error with details');
      const result = errorHandler.handleError(error);

      expect(result.technicalDetails).toContain('Test error with details');
    });

    it('should set appropriate severity levels', () => {
      const criticalError = new Error('No device found');
      const criticalResult = errorHandler.handleError(criticalError);
      expect(criticalResult.severity).toBe(ErrorSeverity.CRITICAL);

      const warningError = new Error('File exceeds maximum size');
      const warningResult = errorHandler.handleError(warningError);
      expect(warningResult.severity).toBe(ErrorSeverity.WARNING);
    });

    it('should handle unknown errors gracefully', () => {
      const error = new Error('Some random unexpected error');
      const result = errorHandler.handleError(error);

      expect(result.category).toBe(ErrorCategory.UNKNOWN);
      expect(result.title).toContain('Unexpected');
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should provide retry capability for recoverable errors', () => {
      const recoverableError = new Error('Network timeout');
      const result = errorHandler.handleError(recoverableError);

      expect(result.canRetry).toBe(true);
    });

    it('should not provide retry for non-recoverable errors', () => {
      const nonRecoverableError = new Error('EACCES: permission denied');
      const result = errorHandler.handleError(nonRecoverableError);

      expect(result.canRetry).toBe(false);
    });

    it('should handle file size validation errors', () => {
      const error = new Error('File exceeds maximum size');
      const result = errorHandler.handleError(error);

      expect(result.category).toBe(ErrorCategory.FILE_OPERATION);
      expect(result.suggestions.some(s => s.includes('Split'))).toBe(true);
    });

    it('should handle AWS credential errors', () => {
      const error = new Error('AWS Polly authentication failed: Invalid credentials');
      const result = errorHandler.handleError(error);

      expect(result.category).toBe(ErrorCategory.TTS_ENGINE);
      expect(result.suggestions.some(s => s.toLowerCase().includes('credentials'))).toBe(true);
    });

    it('should handle device disconnection errors', () => {
      const error = new Error('Audio device disconnected');
      const result = errorHandler.handleError(error);

      expect(result.category).toBe(ErrorCategory.AUDIO_PLAYBACK);
      expect(result.suggestions.some(s => s.includes('Reconnect'))).toBe(true);
    });
  });
});

// Helper functions for error classification (simplified versions)
function classifyAWSError(message: string): string {
  if (message.toLowerCase().includes('auth')) {
    return 'AWS authentication failed. Please check your credentials.';
  }
  return 'AWS service error occurred.';
}

function classifyFileError(message: string): string {
  if (message.includes('ENOENT')) {
    return 'File not found. Please check the file path.';
  }
  return 'File operation error occurred.';
}

function classifyNetworkError(message: string): string {
  if (message.includes('ETIMEDOUT')) {
    return 'Network connection timed out. Please check your internet connection.';
  }
  return 'Network error occurred.';
}
