import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { ConfigService } from '../../services/config.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, MatIconModule, FormsModule],
  templateUrl: './settings.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SettingsPage {
  private configService = inject(ConfigService);
  private router = inject(Router);

  settings = this.configService.voiceSettings;

  goBack() {
    this.router.navigate(['/setup']);
  }

  updateGender(gender: string) {
    this.configService.updateVoiceSettings({ gender: gender as 'male' | 'female' | 'neutral' });
  }

  updateSpeed(event: Event) {
    const speed = parseFloat((event.target as HTMLInputElement).value);
    this.configService.updateVoiceSettings({ speed });
  }

  updatePitch(event: Event) {
    const pitch = parseInt((event.target as HTMLInputElement).value);
    this.configService.updateVoiceSettings({ pitch });
  }

  updateAccent(event: Event) {
    const accent = (event.target as HTMLSelectElement).value;
    this.configService.updateVoiceSettings({ accent });
  }

  getPitchLabel(val: number) {
    if (val === 50) return 'Default';
    if (val < 40) return 'Deep';
    if (val > 60) return 'High';
    return 'Natural';
  }

  save() {
    this.goBack();
  }
}
