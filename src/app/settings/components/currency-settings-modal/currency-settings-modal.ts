import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CURRENCY_OPTIONS,
  SettingsService,
  UserSettings,
} from '../../../shared/services/settings.service';

@Component({
  selector: 'app-currency-settings-modal',
  imports: [CommonModule, FormsModule],
  templateUrl: './currency-settings-modal.html',
  styleUrl: './currency-settings-modal.scss',
})
export class CurrencySettingsModal implements OnInit {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly settingsService = inject(SettingsService);

  @Input({ required: true }) settings!: UserSettings;
  @Output() readonly saved = new EventEmitter<UserSettings>();
  @Output() readonly closed = new EventEmitter<void>();

  readonly currencyOptions = CURRENCY_OPTIONS;
  isSaving = false;
  saveError = '';
  form: {
    currency: string;
    formatMoney: 'standard' | 'financial';
  } = {
    currency: 'USD',
    formatMoney: 'standard',
  };

  ngOnInit(): void {
    this.form = {
      currency: this.settings.currency,
      formatMoney: this.settings.formatMoney,
    };
  }

  onSubmit(): void {
    if (this.isSaving) {
      return;
    }

    this.isSaving = true;
    this.saveError = '';
    this.settingsService.updateSettings(this.form).subscribe({
      next: (settings) => {
        this.isSaving = false;
        this.changeDetector.markForCheck();
        this.saved.emit(settings);
      },
      error: (error: unknown) => {
        this.saveError = error instanceof Error
          ? error.message
          : 'No se pudieron guardar las preferencias.';
        this.isSaving = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  close(): void {
    if (!this.isSaving) {
      this.closed.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.isSaving) {
      this.close();
    }
  }
}
