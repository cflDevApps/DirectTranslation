import { Injectable, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface VoiceSettings {
  gender: 'male' | 'female' | 'neutral';
  speed: number;
  pitch: number;
  accent: string;
}

export interface SessionConfig {
  fromLanguage: string;
  toLanguage: string;
  microphoneId: string;
}

@Injectable({
  providedIn: 'root'
})
export class ConfigService {
  private readonly STORAGE_KEY_VOICE = 'linguist_voice_settings';
  private platformId = inject(PLATFORM_ID);
  
  voiceSettings = signal<VoiceSettings>(this.loadVoiceSettings());
  sessionConfig = signal<SessionConfig | null>(null);

  private loadVoiceSettings(): VoiceSettings {
    if (isPlatformBrowser(this.platformId)) {
      const saved = localStorage.getItem(this.STORAGE_KEY_VOICE);
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error('Failed to parse voice settings', e);
        }
      }
    }
    return {
      gender: 'female',
      speed: 1.0,
      pitch: 50,
      accent: 'en-US'
    };
  }

  updateVoiceSettings(settings: Partial<VoiceSettings>) {
    this.voiceSettings.update(s => {
      const newSettings = { ...s, ...settings } as VoiceSettings;
      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem(this.STORAGE_KEY_VOICE, JSON.stringify(newSettings));
      }
      return newSettings;
    });
  }

  setSessionConfig(config: SessionConfig) {
    this.sessionConfig.set(config);
  }
}
