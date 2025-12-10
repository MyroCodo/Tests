/**
 * Error Logger
 * Logs errors to file for debugging
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

/**
 * Error log entry
 */
interface ErrorLogEntry {
  timestamp: string;
  level: 'error' | 'warn' | 'info';
  category: string;
  message: string;
  stack?: string;
  context?: Record<string, any>;
}

/**
 * Error Logger class
 */
export class ErrorLogger {
  private logFilePath: string;
  private logDir: string;

  constructor(logDir?: string) {
    // Default log directory: ~/.emergency-tts-presenter/logs/
    this.logDir = logDir || path.join(os.homedir(), '.emergency-tts-presenter', 'logs');
    
    // Ensure log directory exists
    this.ensureLogDirectory();
    
    // Log file path with date
    const date = new Date().toISOString().split('T')[0];
    this.logFilePath = path.join(this.logDir, `app-${date}.log`);
  }

  /**
   * Ensure log directory exists
   */
  private ensureLogDirectory(): void {
    try {
      if (!fs.existsSync(this.logDir)) {
        fs.mkdirSync(this.logDir, { recursive: true });
      }
    } catch (error) {
      console.error('Failed to create log directory:', error);
    }
  }

  /**
   * Log an error
   */
  error(category: string, message: string, error?: Error, context?: Record<string, any>): void {
    const entry: ErrorLogEntry = {
      timestamp: new Date().toISOString(),
      level: 'error',
      category,
      message,
      stack: error?.stack,
      context
    };
    
    this.writeLog(entry);
  }

  /**
   * Log a warning
   */
  warn(category: string, message: string, context?: Record<string, any>): void {
    const entry: ErrorLogEntry = {
      timestamp: new Date().toISOString(),
      level: 'warn',
      category,
      message,
      context
    };
    
    this.writeLog(entry);
  }

  /**
   * Log an info message
   */
  info(category: string, message: string, context?: Record<string, any>): void {
    const entry: ErrorLogEntry = {
      timestamp: new Date().toISOString(),
      level: 'info',
      category,
      message,
      context
    };
    
    this.writeLog(entry);
  }

  /**
   * Write log entry to file
   */
  private writeLog(entry: ErrorLogEntry): void {
    try {
      const logLine = this.formatLogEntry(entry);
      fs.appendFileSync(this.logFilePath, logLine + '\n', 'utf8');
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  /**
   * Format log entry as string
   */
  private formatLogEntry(entry: ErrorLogEntry): string {
    const parts = [
      `[${entry.timestamp}]`,
      `[${entry.level.toUpperCase()}]`,
      `[${entry.category}]`,
      entry.message
    ];
    
    if (entry.stack) {
      parts.push(`\nStack: ${entry.stack}`);
    }
    
    if (entry.context) {
      parts.push(`\nContext: ${JSON.stringify(entry.context, null, 2)}`);
    }
    
    return parts.join(' ');
  }

  /**
   * Get log file path
   */
  getLogFilePath(): string {
    return this.logFilePath;
  }

  /**
   * Clear old log files (keep last 7 days)
   */
  clearOldLogs(daysToKeep: number = 7): void {
    try {
      const files = fs.readdirSync(this.logDir);
      const now = Date.now();
      const maxAge = daysToKeep * 24 * 60 * 60 * 1000;
      
      files.forEach(file => {
        const filePath = path.join(this.logDir, file);
        const stats = fs.statSync(filePath);
        const age = now - stats.mtimeMs;
        
        if (age > maxAge) {
          fs.unlinkSync(filePath);
          console.log(`Deleted old log file: ${file}`);
        }
      });
    } catch (error) {
      console.error('Failed to clear old logs:', error);
    }
  }
}

// Singleton instance
let errorLoggerInstance: ErrorLogger | null = null;

/**
 * Get error logger instance
 */
export function getErrorLogger(logDir?: string): ErrorLogger {
  if (!errorLoggerInstance) {
    errorLoggerInstance = new ErrorLogger(logDir);
  }
  return errorLoggerInstance;
}
