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
import { GoalItem, GoalsService } from '../../../shared/services/goals.service';

@Component({
  selector: 'app-goal-form-modal',
  imports: [CommonModule, FormsModule],
  templateUrl: './goal-form-modal.html',
  styleUrl: './goal-form-modal.scss',
})
export class GoalFormModal implements OnInit {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly goalsService = inject(GoalsService);

  @Input() goal: GoalItem | null = null;
  @Output() readonly saved = new EventEmitter<GoalItem>();
  @Output() readonly closed = new EventEmitter<void>();

  isSaving = false;
  saveError = '';
  form = {
    name: '',
    targetAmount: 0,
    currentAmount: 0,
    deadline: this.getToday(),
  };

  get isEditing(): boolean {
    return this.goal !== null;
  }

  ngOnInit(): void {
    if (this.goal) {
      this.form = {
        name: this.goal.name,
        targetAmount: this.goal.targetAmount,
        currentAmount: this.goal.currentAmount,
        deadline: this.goal.deadline,
      };
    }
  }

  onSubmit(): void {
    if (this.isSaving) {
      return;
    }

    const name = this.form.name.trim();
    if (
      !name
      || name.length > 100
      || !Number.isFinite(this.form.targetAmount)
      || this.form.targetAmount <= 0
      || !Number.isFinite(this.form.currentAmount)
      || this.form.currentAmount < 0
      || !this.form.deadline
    ) {
      this.saveError = 'Verifica el nombre, los montos y la fecha límite.';
      return;
    }

    this.isSaving = true;
    this.saveError = '';
    const payload = {
      name,
      targetAmount: Number(this.form.targetAmount),
      currentAmount: Number(this.form.currentAmount),
      deadline: this.form.deadline,
    };
    const request = this.goal
      ? this.goalsService.updateGoal(this.goal.id, payload)
      : this.goalsService.createGoal(payload);

    request.subscribe({
      next: (goal) => {
        this.isSaving = false;
        this.changeDetector.markForCheck();
        this.saved.emit(goal);
        this.close();
      },
      error: (error: unknown) => {
        this.saveError = error instanceof Error
          ? error.message
          : this.isEditing
            ? 'No se pudo actualizar la meta.'
            : 'No se pudo crear la meta.';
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

  private getToday(): string {
    const today = new Date();
    return [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
  }
}
