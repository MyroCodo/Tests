/**
 * IPC Error Handler
 * Wraps IPC handlers with error handling and user-friendly error responses
 */

import { getErrorHandler, UserFriendlyError } from '../shared/errorHandler';

/**
 * Wrap an IPC handler with error handling
 * Catches errors and returns user-friendly error information
 */
export function wrapIPCHandler<T extends any[], R>(
  handler: (...args: T) => Promise<R>
): (...args: T) => Promise<R | { error: UserFriendlyError }> {
  return async (...args: T): Promise<R | { error: UserFriendlyError }> => {
    try {
      return await handler(...args);
    } catch (error) {
      const errorHandler = getErrorHandler();
      const userFriendlyError = errorHandler.handleError(error as Error);
      
      // Return error in a format that can be sent over IPC
      return {
        error: userFriendlyError
      };
    }
  };
}

/**
 * Check if a result is an error response
 */
export function isErrorResponse(result: any): result is { error: UserFriendlyError } {
  return result && typeof result === 'object' && 'error' in result;
}
