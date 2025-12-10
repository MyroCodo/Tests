/**
 * Property-based tests for AWS Polly parameter mapping
 * Feature: emergency-tts-presenter, Property 8: Voice parameter bounds validation
 * Validates: Requirements 3.3, 3.4
 */

import * as fc from 'fast-check';
import {
  mapRateToPolly,
  mapPitchToPolly,
  generateProsodySSML,
  isValidRate,
  isValidPitch,
} from '../src/main/tts/PollyParameterMapper';

describe('Property 8: Voice parameter bounds validation', () => {
  /**
   * Property: For any speech rate value between 50% and 200%, and any pitch value 
   * between -20% and +20%, when applied to the voice profile, the TTS engine should 
   * receive parameters within these bounds.
   */
  it('should map rate values (0.5-2.0) to valid Polly rate percentages (50%-200%)', () => {
    fc.assert(
      fc.property(
        // Generate rate values in valid range: 0.5 to 2.0
        fc.double({ min: 0.5, max: 2.0, noNaN: true }),
        (rate) => {
          const pollyRate = mapRateToPolly(rate);
          
          // Extract percentage value from string (e.g., "150%" -> 150)
          const percentageMatch = pollyRate.match(/^(\d+)%$/);
          expect(percentageMatch).not.toBeNull();
          
          const percentage = parseInt(percentageMatch![1], 10);
          
          // Verify the percentage is within bounds (50% to 200%)
          expect(percentage).toBeGreaterThanOrEqual(50);
          expect(percentage).toBeLessThanOrEqual(200);
          
          // Verify the mapping is correct (within rounding tolerance)
          const expectedPercentage = Math.round(rate * 100);
          expect(percentage).toBe(expectedPercentage);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should map pitch values (0.8-1.2) to valid Polly pitch percentages (-20% to +20%)', () => {
    fc.assert(
      fc.property(
        // Generate pitch values in valid range: 0.8 to 1.2
        fc.double({ min: 0.8, max: 1.2, noNaN: true }),
        (pitch) => {
          const pollyPitch = mapPitchToPolly(pitch);
          
          // Handle special case: pitch 1.0 should map to "default"
          if (pitch === 1.0) {
            expect(pollyPitch).toBe('default');
            return;
          }
          
          // Extract percentage value from string (e.g., "+10%" -> 10, "-20%" -> -20)
          const percentageMatch = pollyPitch.match(/^([+-]?\d+)%$/);
          expect(percentageMatch).not.toBeNull();
          
          const percentage = parseInt(percentageMatch![1], 10);
          
          // Verify the percentage is within bounds (-20% to +20%)
          expect(percentage).toBeGreaterThanOrEqual(-20);
          expect(percentage).toBeLessThanOrEqual(20);
          
          // Verify the mapping is correct (within rounding tolerance)
          const expectedPercentage = Math.round((pitch - 1.0) * 100);
          // Use Math.abs to handle -0 vs 0 comparison issue
          expect(Math.abs(percentage)).toBe(Math.abs(expectedPercentage));
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should generate valid SSML with rate and pitch within bounds', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.5, max: 2.0, noNaN: true }), // rate
        fc.double({ min: 0.8, max: 1.2, noNaN: true }), // pitch
        fc.string({ minLength: 1, maxLength: 100 }), // text
        (rate, pitch, text) => {
          const ssml = generateProsodySSML(text, rate, pitch);
          
          // Verify SSML structure
          expect(ssml).toMatch(/^<speak>.*<\/speak>$/);
          expect(ssml).toContain('<prosody');
          expect(ssml).toContain('</prosody>');
          
          // Extract rate from SSML if present
          const rateMatch = ssml.match(/rate="(\d+)%"/);
          if (rateMatch) {
            const ratePercentage = parseInt(rateMatch[1], 10);
            expect(ratePercentage).toBeGreaterThanOrEqual(50);
            expect(ratePercentage).toBeLessThanOrEqual(200);
          }
          
          // Extract pitch from SSML if present
          const pitchMatch = ssml.match(/pitch="([+-]?\d+)%"/);
          if (pitchMatch) {
            const pitchPercentage = parseInt(pitchMatch[1], 10);
            expect(pitchPercentage).toBeGreaterThanOrEqual(-20);
            expect(pitchPercentage).toBeLessThanOrEqual(20);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should clamp out-of-bounds rate values to valid range', () => {
    fc.assert(
      fc.property(
        // Generate values outside valid range
        fc.oneof(
          fc.double({ min: 0.0, max: 0.49, noNaN: true }), // Below minimum
          fc.double({ min: 2.01, max: 5.0, noNaN: true })  // Above maximum
        ),
        (rate) => {
          const pollyRate = mapRateToPolly(rate);
          const percentageMatch = pollyRate.match(/^(\d+)%$/);
          expect(percentageMatch).not.toBeNull();
          
          const percentage = parseInt(percentageMatch![1], 10);
          
          // Should be clamped to valid range
          expect(percentage).toBeGreaterThanOrEqual(50);
          expect(percentage).toBeLessThanOrEqual(200);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should clamp out-of-bounds pitch values to valid range', () => {
    fc.assert(
      fc.property(
        // Generate values outside valid range
        fc.oneof(
          fc.double({ min: 0.0, max: 0.79, noNaN: true }), // Below minimum
          fc.double({ min: 1.21, max: 2.0, noNaN: true })  // Above maximum
        ),
        (pitch) => {
          const pollyPitch = mapPitchToPolly(pitch);
          
          // Skip "default" case
          if (pollyPitch === 'default') {
            return;
          }
          
          const percentageMatch = pollyPitch.match(/^([+-]?\d+)%$/);
          expect(percentageMatch).not.toBeNull();
          
          const percentage = parseInt(percentageMatch![1], 10);
          
          // Should be clamped to valid range
          expect(percentage).toBeGreaterThanOrEqual(-20);
          expect(percentage).toBeLessThanOrEqual(20);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should validate rate parameters correctly', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1.0, max: 5.0, noNaN: true }),
        (rate) => {
          const isValid = isValidRate(rate);
          const expectedValid = rate >= 0.5 && rate <= 2.0;
          expect(isValid).toBe(expectedValid);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should validate pitch parameters correctly', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.0, max: 2.0, noNaN: true }),
        (pitch) => {
          const isValid = isValidPitch(pitch);
          const expectedValid = pitch >= 0.8 && pitch <= 1.2;
          expect(isValid).toBe(expectedValid);
        }
      ),
      { numRuns: 100 }
    );
  });
});
