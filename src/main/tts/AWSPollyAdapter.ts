/**
 * AWS Polly Adapter - Cloud-based text-to-speech implementation
 */

import {
  PollyClient,
  SynthesizeSpeechCommand,
  DescribeVoicesCommand,
  Voice as PollyVoice,
  Engine,
  OutputFormat,
  TextType,
} from '@aws-sdk/client-polly';
import { AudioBuffer, Voice, AWSCredentials } from '../../shared/types';
import { generateProsodySSML } from './PollyParameterMapper';

/**
 * Options for AWS Polly synthesis
 */
export interface PollyOptions {
  engine: 'standard' | 'neural';
  rate: string; // e.g., "100%", "150%"
  pitch: string; // e.g., "default", "+10%"
  outputFormat: 'mp3' | 'pcm';
}

/**
 * AWS Polly TTS Adapter
 */
export class AWSPollyAdapter {
  private client: PollyClient;
  private region: string;

  /**
   * Create a new AWS Polly adapter
   * @param region AWS region (default: us-east-1)
   * @param credentials Optional AWS credentials (if not provided, uses environment/IAM)
   */
  constructor(region: string = 'us-east-1', credentials?: AWSCredentials) {
    this.region = region;

    const clientConfig: any = {
      region: this.region,
    };

    // Add credentials if provided
    if (credentials) {
      clientConfig.credentials = {
        accessKeyId: credentials.accessKeyId,
        secretAccessKey: credentials.secretAccessKey,
      };
    }

    this.client = new PollyClient(clientConfig);
  }

  /**
   * Synthesize text to speech using AWS Polly
   * @param text Text to synthesize
   * @param voiceId Polly voice ID (e.g., "Joanna", "Matthew")
   * @param options Synthesis options
   * @returns Audio buffer with synthesized speech
   */
  async synthesize(
    text: string,
    voiceId: string,
    options: PollyOptions
  ): Promise<AudioBuffer> {
    try {
      // Generate SSML with rate and pitch adjustments
      const ssmlText = this.generateSSML(text, options.rate, options.pitch);

      // Prepare synthesis command
      const command = new SynthesizeSpeechCommand({
        Text: ssmlText,
        TextType: TextType.SSML,
        VoiceId: voiceId as any,
        Engine: options.engine === 'neural' ? Engine.NEURAL : Engine.STANDARD,
        OutputFormat: options.outputFormat === 'mp3' ? OutputFormat.MP3 : OutputFormat.PCM,
        SampleRate: options.outputFormat === 'mp3' ? '22050' : '16000',
      });

      // Execute synthesis
      const response = await this.client.send(command);

      // Convert audio stream to buffer
      if (!response.AudioStream) {
        throw new Error('No audio stream returned from Polly');
      }

      const audioData = await this.streamToBuffer(response.AudioStream);

      // Create audio buffer
      const audioBuffer: AudioBuffer = {
        data: audioData,
        format: options.outputFormat,
        sampleRate: options.outputFormat === 'mp3' ? 22050 : 16000,
        channels: 1,
        duration: this.estimateDuration(text, audioData.length, options.outputFormat),
      };

      return audioBuffer;
    } catch (error) {
      throw new Error(`AWS Polly synthesis failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * List available voices from AWS Polly
   * @returns Array of available voices
   */
  async listVoices(): Promise<Voice[]> {
    try {
      const command = new DescribeVoicesCommand({});
      const response = await this.client.send(command);

      if (!response.Voices) {
        return [];
      }

      // Convert Polly voices to our Voice interface
      return response.Voices.map((pollyVoice: PollyVoice) => ({
        id: pollyVoice.Id || 'unknown',
        name: pollyVoice.Name || 'Unknown',
        language: pollyVoice.LanguageCode || 'en-US',
        gender: this.mapGender(pollyVoice.Gender),
        engine: 'aws' as const,
      }));
    } catch (error) {
      throw new Error(`Failed to list Polly voices: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Test AWS connection and credentials
   * @returns true if connection is successful
   */
  async testConnection(): Promise<boolean> {
    try {
      // Try to list voices as a connection test
      await this.listVoices();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Generate SSML with rate and pitch adjustments
   * @param text Plain text to wrap in SSML
   * @param rate Speech rate (e.g., "100%", "150%")
   * @param pitch Speech pitch (e.g., "default", "+10%")
   * @returns SSML formatted text
   */
  private generateSSML(text: string, rate: string, pitch: string): string {
    // Parse rate and pitch strings back to numbers for the mapper
    const rateNum = parseFloat(rate) / 100;
    const pitchNum = pitch === 'default' ? 1.0 : 1.0 + (parseFloat(pitch) / 100);
    
    return generateProsodySSML(text, rateNum, pitchNum);
  }

  /**
   * Convert stream to buffer
   */
  private async streamToBuffer(stream: any): Promise<Buffer> {
    const chunks: Uint8Array[] = [];
    
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    
    return Buffer.concat(chunks);
  }

  /**
   * Map Polly gender to our gender type
   */
  private mapGender(pollyGender?: string): 'male' | 'female' | 'neutral' | undefined {
    if (!pollyGender) return undefined;
    
    const gender = pollyGender.toLowerCase();
    if (gender === 'male') return 'male';
    if (gender === 'female') return 'female';
    return 'neutral';
  }

  /**
   * Estimate audio duration based on text length and audio size
   * This is a rough estimate
   */
  private estimateDuration(text: string, audioSize: number, format: string): number {
    // Rough estimate: average speaking rate is ~150 words per minute
    const words = text.split(/\s+/).length;
    const estimatedSeconds = (words / 150) * 60;
    return estimatedSeconds;
  }
}
