/**
 * Voice parameter mapping for AWS Polly
 * Maps application voice parameters to Polly SSML prosody values
 */

/**
 * Map rate parameter (0.5-2.0) to Polly prosody rate percentage
 * @param rate Application rate value (0.5 = 50%, 1.0 = 100%, 2.0 = 200%)
 * @returns Polly rate string (e.g., "50%", "100%", "200%")
 */
export function mapRateToPolly(rate: number): string {
  // Handle NaN and invalid values
  if (!isFinite(rate) || isNaN(rate)) {
    return '100%'; // Default to normal rate
  }
  
  // Clamp rate to valid range
  const clampedRate = Math.max(0.5, Math.min(2.0, rate));
  
  // Convert to percentage
  const percentage = Math.round(clampedRate * 100);
  
  return `${percentage}%`;
}

/**
 * Map pitch parameter (0.8-1.2) to Polly prosody pitch percentage
 * @param pitch Application pitch value (0.8 = -20%, 1.0 = default, 1.2 = +20%)
 * @returns Polly pitch string (e.g., "-20%", "default", "+20%")
 */
export function mapPitchToPolly(pitch: number): string {
  // Handle NaN and invalid values
  if (!isFinite(pitch) || isNaN(pitch)) {
    return 'default'; // Default to normal pitch
  }
  
  // Clamp pitch to valid range
  const clampedPitch = Math.max(0.8, Math.min(1.2, pitch));
  
  // Convert to percentage offset from 1.0 (default)
  if (clampedPitch === 1.0) {
    return 'default';
  }
  
  const percentageOffset = Math.round((clampedPitch - 1.0) * 100);
  
  if (percentageOffset > 0) {
    return `+${percentageOffset}%`;
  } else {
    return `${percentageOffset}%`;
  }
}

/**
 * Generate SSML prosody tags for rate and pitch adjustments
 * @param text Text content to wrap
 * @param rate Application rate value (0.5-2.0)
 * @param pitch Application pitch value (0.8-1.2)
 * @returns SSML string with prosody tags
 */
export function generateProsodySSML(text: string, rate: number, pitch: number): string {
  const rateStr = mapRateToPolly(rate);
  const pitchStr = mapPitchToPolly(pitch);
  
  // Escape XML special characters
  const escapedText = escapeXML(text);
  
  // Build SSML
  let ssml = '<speak>';
  ssml += '<prosody';
  
  // Only add rate if not 100%
  if (rateStr !== '100%') {
    ssml += ` rate="${rateStr}"`;
  }
  
  // Only add pitch if not default
  if (pitchStr !== 'default' && pitchStr !== '+0%') {
    ssml += ` pitch="${pitchStr}"`;
  }
  
  ssml += `>${escapedText}</prosody>`;
  ssml += '</speak>';
  
  return ssml;
}

/**
 * Escape XML special characters for SSML
 * @param text Text to escape
 * @returns Escaped text safe for XML
 */
export function escapeXML(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Validate rate parameter is within bounds
 * @param rate Rate value to validate
 * @returns true if valid, false otherwise
 */
export function isValidRate(rate: number): boolean {
  return rate >= 0.5 && rate <= 2.0;
}

/**
 * Validate pitch parameter is within bounds
 * @param pitch Pitch value to validate
 * @returns true if valid, false otherwise
 */
export function isValidPitch(pitch: number): boolean {
  return pitch >= 0.8 && pitch <= 1.2;
}
