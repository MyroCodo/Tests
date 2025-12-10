/**
 * Error Handler
 * Provides user-friendly error messages and actionable suggestions
 */

import { getErrorLogger } from './errorLogger';

/**
 * Error categories for classification
 */
export enum ErrorCategory {
  TTS_ENGINE = 'TTS_ENGINE',
  FILE_OPERATION = 'FILE_OPERATION',
  AUDIO_PLAYBACK = 'AUDIO_PLAYBACK',
  NETWORK = 'NETWORK',
  CONFIGURATION = 'CONFIGURATION',
  VALIDATION = 'VALIDATION',
  UNKNOWN = 'UNKNOWN'
}

/**
 * Error severity levels
 */
export enum ErrorSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  CRITICAL = 'CRITICAL'
}

/**
 * User-friendly error information
 */
export interface UserFriendlyError {
  title: string;
  message: string;
  suggestions: string[];
  technicalDetails: string;
  category: ErrorCategory;
  severity: ErrorSeverity;
  canRetry: boolean;
}

/**
 * Error Handler class
 */
export class ErrorHandler {
  private logger = getErrorLogger();

  /**
   * Handle an error and return user-friendly information
   */
  handleError(error: Error, category?: ErrorCategory): UserFriendlyError {
    // Classify error if category not provided
    const errorCategory = category || this.classifyError(error);
    
    // Log the error
    this.logger.error(errorCategory, error.message, error);
    
    // Generate user-friendly error information
    return this.generateUserFriendlyError(error, errorCategory);
  }

  /**
   * Classify error based on error message and type
   */
  private classifyError(error: Error): ErrorCategory {
    const message = error.message.toLowerCase();
    
    // TTS Engine errors
    if (message.includes('polly') || message.includes('tts') || message.includes('synthesis')) {
      return ErrorCategory.TTS_ENGINE;
    }
    
    // File operation errors
    if (message.includes('enoent') || message.includes('file') || message.includes('eacces')) {
      return ErrorCategory.FILE_OPERATION;
    }
    
    // Audio playback errors
    if (message.includes('audio') || message.includes('playback') || message.includes('device')) {
      return ErrorCategory.AUDIO_PLAYBACK;
    }
    
    // Network errors
    if (message.includes('network') || message.includes('etimedout') || message.includes('econnrefused')) {
      return ErrorCategory.NETWORK;
    }
    
    // Configuration errors
    if (message.includes('config') || message.includes('credentials') || message.includes('auth')) {
      return ErrorCategory.CONFIGURATION;
    }
    
    // Validation errors
    if (message.includes('invalid') || message.includes('validation') || message.includes('exceeds')) {
      return ErrorCategory.VALIDATION;
    }
    
    return ErrorCategory.UNKNOWN;
  }

  /**
   * Generate user-friendly error information
   */
  private generateUserFriendlyError(error: Error, category: ErrorCategory): UserFriendlyError {
    switch (category) {
      case ErrorCategory.TTS_ENGINE:
        return this.handleTTSError(error);
      
      case ErrorCategory.FILE_OPERATION:
        return this.handleFileError(error);
      
      case ErrorCategory.AUDIO_PLAYBACK:
        return this.handleAudioError(error);
      
      case ErrorCategory.NETWORK:
        return this.handleNetworkError(error);
      
      case ErrorCategory.CONFIGURATION:
        return this.handleConfigError(error);
      
      case ErrorCategory.VALIDATION:
        return this.handleValidationError(error);
      
      default:
        return this.handleUnknownError(error);
    }
  }

  /**
   * Handle TTS engine errors
   */
  private handleTTSError(error: Error): UserFriendlyError {
    const message = error.message.toLowerCase();
    
    // AWS Polly authentication errors
    if (message.includes('auth') || message.includes('credentials')) {
      return {
        title: 'TTS Authentication Failed',
        message: 'Unable to authenticate with AWS Polly. Your AWS credentials may be invalid or expired.',
        suggestions: [
          'Check your AWS credentials in Settings',
          'Verify your AWS account has Polly permissions',
          'Try using local TTS as a fallback',
          'Contact your AWS administrator'
        ],
        technicalDetails: error.message,
        category: ErrorCategory.TTS_ENGINE,
        severity: ErrorSeverity.ERROR,
        canRetry: true
      };
    }
    
    // AWS Polly rate limiting
    if (message.includes('rate') || message.includes('throttl')) {
      return {
        title: 'TTS Rate Limit Exceeded',
        message: 'Too many requests to AWS Polly. The service is temporarily limiting your requests.',
        suggestions: [
          'Wait a few moments and try again',
          'Enable audio caching to reduce requests',
          'Switch to local TTS temporarily',
          'Consider upgrading your AWS service limits'
        ],
        technicalDetails: error.message,
        category: ErrorCategory.TTS_ENGINE,
        severity: ErrorSeverity.WARNING,
        canRetry: true
      };
    }
    
    // Local TTS not available
    if (message.includes('not found') || message.includes('not installed')) {
      return {
        title: 'Local TTS Engine Not Available',
        message: 'The local text-to-speech engine is not installed or cannot be found on your system.',
        suggestions: [
          'Install a TTS engine for your platform:',
          '  • macOS: Built-in (should work automatically)',
          '  • Linux: Install espeak-ng or festival',
          '  • Windows: Built-in SAPI 5 (should work automatically)',
          'Configure AWS Polly as an alternative',
          'Restart the application after installing TTS'
        ],
        technicalDetails: error.message,
        category: ErrorCategory.TTS_ENGINE,
        severity: ErrorSeverity.ERROR,
        canRetry: false
      };
    }
    
    // Generic TTS error
    return {
      title: 'Text-to-Speech Error',
      message: 'An error occurred while converting text to speech.',
      suggestions: [
        'Try again with different text',
        'Check your TTS engine settings',
        'Try switching between AWS Polly and local TTS',
        'Restart the application'
      ],
      technicalDetails: error.message,
      category: ErrorCategory.TTS_ENGINE,
      severity: ErrorSeverity.ERROR,
      canRetry: true
    };
  }

  /**
   * Handle file operation errors
   */
  private handleFileError(error: Error): UserFriendlyError {
    const message = error.message.toLowerCase();
    
    // File not found
    if (message.includes('enoent') || message.includes('not found')) {
      return {
        title: 'File Not Found',
        message: 'The requested file could not be found.',
        suggestions: [
          'Check that the file path is correct',
          'Verify the file has not been moved or deleted',
          'Try browsing for the file again',
          'Check file permissions'
        ],
        technicalDetails: error.message,
        category: ErrorCategory.FILE_OPERATION,
        severity: ErrorSeverity.ERROR,
        canRetry: true
      };
    }
    
    // Permission denied
    if (message.includes('eacces') || message.includes('permission')) {
      return {
        title: 'Permission Denied',
        message: 'You do not have permission to access this file.',
        suggestions: [
          'Check file permissions',
          'Try running the application with appropriate permissions',
          'Move the file to a location you have access to',
          'Contact your system administrator'
        ],
        technicalDetails: error.message,
        category: ErrorCategory.FILE_OPERATION,
        severity: ErrorSeverity.ERROR,
        canRetry: false
      };
    }
    
    // File too large
    if (message.includes('exceeds') || message.includes('too large')) {
      return {
        title: 'File Too Large',
        message: 'The selected file exceeds the maximum allowed size of 100KB.',
        suggestions: [
          'Split your script into smaller files',
          'Remove unnecessary content',
          'Use a text editor to reduce file size',
          'Consider using multiple script files'
        ],
        technicalDetails: error.message,
        category: ErrorCategory.FILE_OPERATION,
        severity: ErrorSeverity.WARNING,
        canRetry: false
      };
    }
    
    // Generic file error
    return {
      title: 'File Operation Error',
      message: 'An error occurred while working with the file.',
      suggestions: [
        'Check that the file is not open in another program',
        'Verify you have read/write permissions',
        'Try saving to a different location',
        'Restart the application'
      ],
      technicalDetails: error.message,
      category: ErrorCategory.FILE_OPERATION,
      severity: ErrorSeverity.ERROR,
      canRetry: true
    };
  }

  /**
   * Handle audio playback errors
   */
  private handleAudioError(error: Error): UserFriendlyError {
    const message = error.message.toLowerCase();
    
    // No audio device
    if (message.includes('no device') || message.includes('device not found')) {
      return {
        title: 'No Audio Device Found',
        message: 'No audio output device is available or connected.',
        suggestions: [
          'Check that speakers or headphones are connected',
          'Verify audio device is enabled in system settings',
          'Try selecting a different audio device in Settings',
          'Restart your computer'
        ],
        technicalDetails: error.message,
        category: ErrorCategory.AUDIO_PLAYBACK,
        severity: ErrorSeverity.CRITICAL,
        canRetry: true
      };
    }
    
    // Device disconnected
    if (message.includes('disconnect') || message.includes('unavailable')) {
      return {
        title: 'Audio Device Disconnected',
        message: 'The selected audio device was disconnected during playback.',
        suggestions: [
          'Reconnect your audio device',
          'Select a different audio device in Settings',
          'Check audio cable connections',
          'Try using the default audio device'
        ],
        technicalDetails: error.message,
        category: ErrorCategory.AUDIO_PLAYBACK,
        severity: ErrorSeverity.ERROR,
        canRetry: true
      };
    }
    
    // Generic audio error
    return {
      title: 'Audio Playback Error',
      message: 'An error occurred while playing audio.',
      suggestions: [
        'Check your audio device settings',
        'Try adjusting the volume',
        'Select a different audio output device',
        'Restart the application'
      ],
      technicalDetails: error.message,
      category: ErrorCategory.AUDIO_PLAYBACK,
      severity: ErrorSeverity.ERROR,
      canRetry: true
    };
  }

  /**
   * Handle network errors
   */
  private handleNetworkError(error: Error): UserFriendlyError {
    const message = error.message.toLowerCase();
    
    // Connection timeout
    if (message.includes('timeout') || message.includes('etimedout')) {
      return {
        title: 'Connection Timeout',
        message: 'The connection to AWS Polly timed out. This may be due to slow or unstable internet.',
        suggestions: [
          'Check your internet connection',
          'Try again in a few moments',
          'Switch to local TTS for offline use',
          'Check if AWS services are experiencing issues'
        ],
        technicalDetails: error.message,
        category: ErrorCategory.NETWORK,
        severity: ErrorSeverity.WARNING,
        canRetry: true
      };
    }
    
    // Connection refused
    if (message.includes('refused') || message.includes('econnrefused')) {
      return {
        title: 'Connection Refused',
        message: 'Unable to connect to AWS Polly. The service may be unavailable.',
        suggestions: [
          'Check your internet connection',
          'Verify AWS Polly is available in your region',
          'Check firewall settings',
          'Use local TTS as a fallback'
        ],
        technicalDetails: error.message,
        category: ErrorCategory.NETWORK,
        severity: ErrorSeverity.ERROR,
        canRetry: true
      };
    }
    
    // Generic network error
    return {
      title: 'Network Error',
      message: 'A network error occurred while communicating with AWS Polly.',
      suggestions: [
        'Check your internet connection',
        'Try again in a few moments',
        'Switch to local TTS for offline use',
        'Check your network proxy settings'
      ],
      technicalDetails: error.message,
      category: ErrorCategory.NETWORK,
      severity: ErrorSeverity.ERROR,
      canRetry: true
    };
  }

  /**
   * Handle configuration errors
   */
  private handleConfigError(error: Error): UserFriendlyError {
    return {
      title: 'Configuration Error',
      message: 'There is a problem with the application configuration.',
      suggestions: [
        'Check your settings in the Settings dialog',
        'Verify AWS credentials are correct',
        'Try resetting to default settings',
        'Reinstall the application if problem persists'
      ],
      technicalDetails: error.message,
      category: ErrorCategory.CONFIGURATION,
      severity: ErrorSeverity.ERROR,
      canRetry: true
    };
  }

  /**
   * Handle validation errors
   */
  private handleValidationError(error: Error): UserFriendlyError {
    return {
      title: 'Invalid Input',
      message: 'The provided input is invalid or does not meet requirements.',
      suggestions: [
        'Check that your input meets the requirements',
        'Verify text length is under 500 characters',
        'Remove any special characters if needed',
        'Try with different input'
      ],
      technicalDetails: error.message,
      category: ErrorCategory.VALIDATION,
      severity: ErrorSeverity.WARNING,
      canRetry: true
    };
  }

  /**
   * Handle unknown errors
   */
  private handleUnknownError(error: Error): UserFriendlyError {
    return {
      title: 'Unexpected Error',
      message: 'An unexpected error occurred.',
      suggestions: [
        'Try the operation again',
        'Restart the application',
        'Check the error log for details',
        'Contact support if the problem persists'
      ],
      technicalDetails: error.message + '\n\n' + (error.stack || ''),
      category: ErrorCategory.UNKNOWN,
      severity: ErrorSeverity.ERROR,
      canRetry: true
    };
  }
}

// Singleton instance
let errorHandlerInstance: ErrorHandler | null = null;

/**
 * Get error handler instance
 */
export function getErrorHandler(): ErrorHandler {
  if (!errorHandlerInstance) {
    errorHandlerInstance = new ErrorHandler();
  }
  return errorHandlerInstance;
}
