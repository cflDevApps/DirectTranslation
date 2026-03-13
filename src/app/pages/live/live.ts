import { Component, ChangeDetectionStrategy, signal, OnInit, OnDestroy, inject, Injectable, PLATFORM_ID, ViewChild, ElementRef, effect } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AudioService } from '../../services/audio.service';
import { ConfigService } from '../../services/config.service';
import { TranslationService } from '../../services/translation.service';

interface TranscriptItem {
  original: string;
  translated: string;
  isFinal: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class HistoryService {
  private readonly STORAGE_KEY = 'linguist_history';
  private platformId = inject(PLATFORM_ID);
  
  history = signal<Session[]>(this.loadHistory());

  private loadHistory(): Session[] {
    if (isPlatformBrowser(this.platformId)) {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  }

  addSession(session: Session) {
    this.history.update(h => {
      const newHistory = [session, ...h];
      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(newHistory));
      }
      return newHistory;
    });
  }

  clearHistory() {
    this.history.set([]);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(this.STORAGE_KEY);
    }
  }
}

interface Session {
  id: number;
  title: string;
  date: string;
  duration: string;
  from: string | undefined;
  to: string | undefined;
  transcripts: TranscriptItem[];
}

@Component({
  selector: 'app-live',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './live.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LivePage implements OnInit, OnDestroy {
  private audioService = inject(AudioService);
  private configService = inject(ConfigService);
  private translationService = inject(TranslationService);
  private historyService = inject(HistoryService);
  public router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  @ViewChild('sourceScroll') sourceScroll?: ElementRef<HTMLDivElement>;
  @ViewChild('targetScroll') targetScroll?: ElementRef<HTMLDivElement>;

  sessionConfig = this.configService.sessionConfig();
  inputLevel = this.audioService.inputLevel;
  permissionError = this.audioService.permissionError;
  
  transcripts = signal<TranscriptItem[]>([]);
  isPaused = signal<boolean>(false);
  isAudioOn = signal<boolean>(true);
  sessionDuration = signal<string>('00:00:00');
  
  private startTime = 0;
  private timerInterval: ReturnType<typeof setInterval> | undefined;
  private mediaRecorder: MediaRecorder | null = null;

  constructor() {
    effect(() => {
      this.transcripts();
      if (isPlatformBrowser(this.platformId)) {
        setTimeout(() => this.scrollToBottom(), 100);
      }
    });
  }

  ngOnInit() {
    if (!this.sessionConfig) {
      this.router.navigate(['/setup']);
      return;
    }

    this.audioService.startMonitoring(this.sessionConfig.microphoneId).then(() => {
      this.startSessionTimer();
      this.initAudioChunking();
    });
  }

  ngOnDestroy() {
    this.audioService.stopMonitoring();
    this.stopSessionTimer();
    this.stopAudioChunking();
  }

  toggleAudio() {
    this.isAudioOn.update(v => !v);
  }

  togglePause() {
    this.isPaused.update(v => !v);
    if (this.isPaused()) {
      this.stopAudioChunking();
    } else {
      this.initAudioChunking();
    }
  }

  stopAndSave() {
    const session = {
      id: Date.now(),
      title: `Lecture - ${new Date().toLocaleDateString()}`,
      date: new Date().toISOString(),
      duration: this.sessionDuration(),
      from: this.sessionConfig?.fromLanguage,
      to: this.sessionConfig?.toLanguage,
      transcripts: this.transcripts()
    };
    this.historyService.addSession(session);
    this.router.navigate(['/history']);
  }

  private startSessionTimer() {
    this.startTime = Date.now();
    this.timerInterval = setInterval(() => {
      if (!this.isPaused()) {
        const elapsed = Date.now() - this.startTime;
        const h = Math.floor(elapsed / 3600000).toString().padStart(2, '0');
        const m = Math.floor((elapsed % 3600000) / 60000).toString().padStart(2, '0');
        const s = Math.floor((elapsed % 60000) / 1000).toString().padStart(2, '0');
        this.sessionDuration.set(`${h}:${m}:${s}`);
      } else {
        // Adjust start time to account for pause
        this.startTime += 1000;
      }
    }, 1000);
  }

  private stopSessionTimer() {
    clearInterval(this.timerInterval);
  }

  private initAudioChunking() {
    if (!isPlatformBrowser(this.platformId)) return;
    
    const stream = this.audioService.currentStream;
    if (!stream) return;

    try {
      this.mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      
      this.mediaRecorder.ondataavailable = async (event) => {
        if (event.data.size > 0 && !this.isPaused()) {
          const reader = new FileReader();
          reader.onloadend = async () => {
            const base64 = (reader.result as string).split(',')[1];
            const result = await this.translationService.transcribeAndTranslate(
              base64,
              this.sessionConfig?.fromLanguage || 'en',
              this.sessionConfig?.toLanguage || 'es'
            );
            
            if (result.original && result.original.trim()) {
              this.transcripts.update(t => [...t, { 
                original: result.original, 
                translated: result.translated || '[Translation Unavailable]', 
                isFinal: true 
              }]);
            }
          };
          reader.readAsDataURL(event.data);
        }
      };

      this.mediaRecorder.start(2000); // Capture in 2-second chunks
    } catch (error) {
      console.error('Error initializing MediaRecorder:', error);
    }
  }

  private stopAudioChunking() {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
    this.mediaRecorder = null;
  }

  private scrollToBottom() {
    if (this.sourceScroll) {
      this.sourceScroll.nativeElement.scrollTop = this.sourceScroll.nativeElement.scrollHeight;
    }
    if (this.targetScroll) {
      this.targetScroll.nativeElement.scrollTop = this.targetScroll.nativeElement.scrollHeight;
    }
  }
}
