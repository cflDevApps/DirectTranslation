import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HistoryService } from '../live/live';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './history.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HistoryPage {
  private historyService = inject(HistoryService);
  private router = inject(Router);

  history = this.historyService.history;

  goBack() {
    this.router.navigate(['/setup']);
  }

  showConfirm = signal(false);

  clearAll() {
    if (this.showConfirm()) {
      this.historyService.clearHistory();
      this.showConfirm.set(false);
    } else {
      this.showConfirm.set(true);
      setTimeout(() => this.showConfirm.set(false), 3000);
    }
  }

  getLangName(code: string | undefined): string {
    if (!code) return 'Unknown';
    const langs: Record<string, string> = {
      en: 'English',
      es: 'Spanish',
      fr: 'French',
      de: 'German',
      zh: 'Mandarin',
      ja: 'Japanese',
      pt: 'Portuguese'
    };
    return langs[code] || code;
  }
}
