import { Component, ChangeDetectionStrategy, signal, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { AudioService } from '../../services/audio.service';
import { ConfigService } from '../../services/config.service';

@Component({
  selector: 'app-setup',
  standalone: true,
  imports: [CommonModule, MatIconModule, FormsModule],
  templateUrl: './setup.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SetupPage implements OnInit, OnDestroy {
  private audioService = inject(AudioService);
  private configService = inject(ConfigService);
  private router = inject(Router);

  languages = [
    { code: 'en', name: 'English (US)', flag: '🇺🇸' },
    { code: 'es', name: 'Spanish', flag: '🇪🇸' },
    { code: 'fr', name: 'French', flag: '🇫🇷' },
    { code: 'de', name: 'German', flag: '🇩🇪' },
    { code: 'zh', name: 'Mandarin', flag: '🇨🇳' },
    { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
    { code: 'pt', name: 'Portuguese', flag: '🇧🇷' }
  ];

  microphones = signal<MediaDeviceInfo[]>([]);
  selectedMic = signal<string>('');
  fromLang = signal<string>('pt');
  toLang = signal<string>('en');
  inputLevel = this.audioService.inputLevel;
  permissionError = this.audioService.permissionError;

  async ngOnInit() {
    const mics = await this.audioService.getMicrophones();
    this.microphones.set(mics);
    if (mics.length > 0) {
      this.selectedMic.set(mics[0].deviceId);
      this.audioService.startMonitoring(mics[0].deviceId);
    }
  }

  ngOnDestroy() {
    this.audioService.stopMonitoring();
  }

  onMicChange() {
    this.audioService.stopMonitoring();
    this.audioService.startMonitoring(this.selectedMic());
  }

  startSession() {
    this.configService.setSessionConfig({
      fromLanguage: this.fromLang(),
      toLanguage: this.toLang(),
      microphoneId: this.selectedMic()
    });
    this.router.navigate(['/live']);
  }

  goToHistory() {
    this.router.navigate(['/history']);
  }

  goToSettings() {
    this.router.navigate(['/settings']);
  }
}
