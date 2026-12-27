/**
 * Zero-latency browser audio interface.
 *
 * Plays each audio chunk immediately via AudioBufferSourceNode scheduling
 * on the Web Audio timeline. No ring buffer, no prebuffering, no state
 * machine — audio is heard as soon as the browser can render it.
 *
 * Trade-off: on very high jitter connections, short silence gaps may be
 * audible between chunks. Use BrowserAudioInterface for jitter-resilient
 * playback, or this class when minimal latency is the priority.
 */
import type { AsyncAudioInterface, AudioData } from "../browser";
export declare class BrowserAudioInterface implements AsyncAudioInterface {
    private audioContext?;
    private mediaStream?;
    private inputWorklet?;
    private sourceNode?;
    private inputCallback?;
    private sampleRate;
    private isRecording;
    private inputGainNode?;
    private inputResampleIdx;
    private inputResamplePrev;
    private readonly inputChunkMs;
    private inputChunkBytes;
    private inputByteRing?;
    private inputByteRingSize;
    private inputByteWrite;
    private inputByteRead;
    private inputByteCount;
    private playbackContext?;
    private nextPlayTime;
    private activeSources;
    private outputLevelCallback?;
    private outputGainNode?;
    private outputGain;
    private removeUnlockListeners?;
    constructor(sampleRate?: number, options?: {
        outputLevelCallback?: (level: {
            rms: number;
            peak: number;
            db: number;
        }) => void;
        /**
         * Output volume gain multiplier. Default is 1.0.
         * Mobile devices often need higher values (e.g., 1.5-2.0) for adequate volume.
         */
        outputGain?: number;
    });
    setOutputLevelCallback(callback: (level: {
        rms: number;
        peak: number;
        db: number;
    }) => void): void;
    /**
     * Set the output volume gain. Values > 1.0 amplify the audio.
     * Mobile devices often need 1.5-2.0 for adequate volume.
     * @param gain - Volume multiplier (1.0 = normal, 2.0 = double volume)
     */
    setOutputGain(gain: number): void;
    /**
     * Get the current output volume gain.
     */
    getOutputGain(): number;
    start(inputCallback: (audioData: AudioData, frameCount: number) => Promise<void>): Promise<void>;
    stop(): Promise<void>;
    output(audio: AudioData, sampleRate?: number): Promise<void>;
    interrupt(): void;
    private setupInputWorklet;
    private resampleForOutput;
    private loadWorklet;
    private getMicStreamWithFallback;
    private handleCapturedSamples;
    private enqueuePcmBytes;
    private writeInputByte;
    private flushInputChunks;
    private resampleFloat32;
    private armUnlockListeners;
    private tryResumeContext;
    private toDataUrl;
    private decodeInt16PCM;
}
