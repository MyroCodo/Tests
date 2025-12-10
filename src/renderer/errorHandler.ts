/**
 * Renderer Error Handler
 * Handles errors in the renderer process and displays error dialog
 */

import { getErrorDialog } from './errorDialog';
import { UserFriendlyError } from '../shared/errorHandler';

/**
 * Handle IPC response and show error dialog if needed
 */
export async function handleIPCResponse<T>(
  promise: Promise<T>,
  retryCallback?: () => void
): Promise<T | null> {
  try {
    const result = await promise;
    
    // Check if result contains an error
    if (result && typeof result === 'object' && 'error' in result) {
      const errorResponse = result as { error: UserFriendlyError };
      showErrorDialog(errorResponse.error, retryCallback);
      return null;
    }
    
    return result;
  } catch (error) {
    // Handle unexpected errors
    const userError: UserFriendlyError = {
      title: 'Unexpected Error',
      message: error instanceof Error ? error.message : 'An unexpected error occurred',
      suggestions: [
        'Try the operation again',
        'Restart the application',
        'Contact support if the problem persists'
      ],
      technicalDetails: error instanceof Error ? (error.stack || error.message) : String(error),
      category: 'UNKNOWN' as any,
      severity: 'ERROR' as any,
      canRetry: true
    };
    
    showErrorDialog(userError, retryCallback);
    return null;
  }
}

/**
 * Show error dialog
 */
export function showErrorDialog(error: UserFriendlyError, retryCallback?: () => void): void {
  const errorDialog = getErrorDialog();
  
  if (retryCallback) {
    errorDialog.setRetryCallback(retryCallback);
  }
  
  errorDialog.show(error);
}

/**
 * Handle error from event listener
 */
export function handleError(error: { message: string; stack?: string; name?: string }): void {
  const userError: UserFriendlyError = {
    title: error.name || 'Error',
    message: error.message,
    suggestions: [
      'Try the operation again',
      'Check the error log for details',
      'Restart the application if the problem persists'
    ],
    technicalDetails: error.stack || error.message,
    category: 'UNKNOWN' as any,
    severity: 'ERROR' as any,
    canRetry: false
  };
  
  showErrorDialog(userError);
}
