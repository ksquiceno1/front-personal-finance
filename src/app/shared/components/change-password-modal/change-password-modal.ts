import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Output,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { PasswordVisibilityDirective } from '../../directives/password-visibility.directive';

@Component({
  selector: 'app-change-password-modal',
  imports: [CommonModule, FormsModule, PasswordVisibilityDirective],
  templateUrl: './change-password-modal.html',
  styleUrl: './change-password-modal.scss',
})
export class ChangePasswordModal {
  private readonly authService = inject(AuthService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  @Output() readonly changed = new EventEmitter<void>();
  @Output() readonly closed = new EventEmitter<void>();

  isSaving = false;
  saveError = '';
  form = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  };

  onSubmit(): void {
    if (this.isSaving) {
      return;
    }

    if (
      !this.form.currentPassword
      || this.form.newPassword.length < 8
      || this.form.newPassword !== this.form.confirmPassword
    ) {
      this.saveError = 'Completa todos los campos y verifica que las contraseñas coincidan.';
      return;
    }

    this.isSaving = true;
    this.saveError = '';
    this.authService.changePassword(this.form).subscribe({
      next: () => {
        this.isSaving = false;
        this.changeDetector.markForCheck();
        this.changed.emit();
      },
      error: (error: unknown) => {
        this.saveError = error instanceof Error
          ? error.message
          : 'No se pudo cambiar la contraseña.';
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
