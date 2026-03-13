import { Injectable, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class AudioService {
  private platformId = inject(PLATFORM_ID);
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  public currentStream: MediaStream | null = null;

  inputLevel = signal<number>(0);
  permissionError = signal<string | null>(null);

  async getMicrophones(): Promise<MediaDeviceInfo[]> {
    if (!isPlatformBrowser(this.platformId)) {
      return [];
    }

    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || !nav.mediaDevices || typeof nav.mediaDevices.enumerateDevices !== 'function') {
      return [];
    }

    try {
      const devices = await nav.mediaDevices.enumerateDevices();
      return devices.filter(device => device.kind === 'audioinput');
    } catch (error) {
      console.error('Error enumerating devices:', error);
      return [];
    }
  }

  async startMonitoring(deviceId?: string) {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || !nav.mediaDevices || typeof nav.mediaDevices.getUserMedia !== 'function') {
      this.permissionError.set('Microphone API not supported in this browser.');
      return;
    }

    try {
      this.permissionError.set(null);
      this.stream = await nav.mediaDevices.getUserMedia({
        audio: deviceId ? { deviceId: { exact: deviceId } } : true
      });
      this.currentStream = this.stream;

      this.audioContext = new AudioContext();
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      this.analyser = this.audioContext.createAnalyser();
      this.microphone = this.audioContext.createMediaStreamSource(this.stream);
      
      this.microphone.connect(this.analyser);
      this.analyser.fftSize = 256;

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateLevel = () => {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(dataArray);
        
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;
        this.inputLevel.set(Math.min(100, (average / 128) * 100));
        
        requestAnimationFrame(updateLevel);
      };

      updateLevel();
    } catch (error: unknown) {
      console.error('Error accessing microphone:', error);
      const err = error as { name?: string; message?: string };
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        this.permissionError.set('Microphone access denied. Please allow access in your browser settings.');
      } else {
        this.permissionError.set('Error accessing microphone: ' + (err.message || 'Unknown error'));
      }
    }
  }

  stopMonitoring() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }
    if (this.audioContext) {
      this.audioContext.close();
    }
    this.inputLevel.set(0);
  }
}
