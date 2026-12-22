import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface ContactSupportForm {
  subject: string;
  email: string;
  message: string;
}

@Component({
  selector: 'app-contact-support-modal',
  imports: [CommonModule, FormsModule],
  templateUrl: './contact-support-modal.html',
  styleUrl: './contact-support-modal.scss',
})
export class ContactSupportModal {
  @Input() errorMessage = '';
  @Input() isSending = false;
  @Output() readonly submitted = new EventEmitter<ContactSupportForm>();
  @Output() readonly closed = new EventEmitter<void>();

  form: ContactSupportForm = {
    subject: '',
    email: '',
    message: '',
  };

  onSubmit(): void {
    if (!this.isSending) {
      this.submitted.emit({ ...this.form });
    }
  }

  close(): void {
    if (!this.isSending) {
      this.closed.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.isSending) {
      this.close();
    }
  }
}
