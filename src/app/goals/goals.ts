import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChartDoughnutComponent } from "../shared/components/chart-doughnut/chart-doughnut.component";
import { ChartDataset } from 'chart.js';
import { ConfirmDialogComponent } from '../shared/components/confirm-dialog/confirm-dialog.component';
import {
  ClosestGoal,
  GoalsChartSummary,
  GoalItem,
  GoalStatusFilter,
  GoalsService,
  GoalsSummary,
} from '../shared/services/goals.service';
import { GoalFormModal } from './components/goal-form-modal/goal-form-modal';

@Component({
  selector: 'app-goals',
  imports: [
    CommonModule,
    FormsModule,
    ChartDoughnutComponent,
    ConfirmDialogComponent,
    GoalFormModal,
  ],
  templateUrl: './goals.html',
  styleUrl: './goals.scss',
})
export class Goals implements OnInit {
  private readonly goalsService = inject(GoalsService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  select: GoalStatusFilter = 'all';
  goalsSummary: GoalsSummary | null = null;
  chartSummary: GoalsChartSummary | null = null;
  closestGoal: ClosestGoal | null = null;
  isLoadingSummary = true;
  isLoadingChartSummary = true;
  isLoadingClosestGoal = true;
  summaryLoadError = '';
  chartSummaryError = '';
  closestGoalError = '';
  isGoalModalOpen = false;
  selectedGoal: GoalItem | null = null;
  openGoalOptionsId: number | null = null;
  pendingDeleteGoal: GoalItem | null = null;
  isDeletingGoal = false;
  deleteGoalError = '';
  goals: GoalItem[] = [];
  isLoadingGoals = true;
  goalsLoadError = '';
  chartLabels: string[] = [];
  dataSets: ChartDataset[] = [];
  private goalsRequestId = 0;
  private readonly chartColors = [
    '#135812',
    '#1257af',
    '#8a2be2',
    '#d97706',
    '#c52118',
    '#0f766e',
    '#be185d',
    '#4b5563',
  ];

  ngOnInit(): void {
    this.loadSummary();
    this.loadChartSummary();
    this.loadClosestGoal();
    this.loadGoals();
  }

  loadSummary(): void {
    this.isLoadingSummary = true;
    this.summaryLoadError = '';
    this.goalsService.getSummary().subscribe({
      next: (summary) => {
        this.goalsSummary = summary;
        this.isLoadingSummary = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.summaryLoadError = error instanceof Error
          ? error.message
          : 'No se pudo cargar el resumen de metas.';
        this.isLoadingSummary = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  loadChartSummary(): void {
    this.isLoadingChartSummary = true;
    this.chartSummaryError = '';
    this.goalsService.getChartSummary().subscribe({
      next: (summary) => {
        this.chartSummary = summary;
        this.chartLabels = summary.goals.map((goal) => goal.name);
        this.dataSets = [{
          label: 'Porcentaje del total objetivo',
          data: summary.goals.map((goal) => goal.percentage),
          backgroundColor: summary.goals.map((_, index) => this.getGoalColor(index)),
        }];
        this.isLoadingChartSummary = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.chartSummaryError = error instanceof Error
          ? error.message
          : 'No se pudo cargar el gráfico de metas.';
        this.isLoadingChartSummary = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  loadClosestGoal(): void {
    this.isLoadingClosestGoal = true;
    this.closestGoalError = '';
    this.goalsService.getClosestGoal().subscribe({
      next: (goal) => {
        this.closestGoal = goal;
        this.isLoadingClosestGoal = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.closestGoalError = error instanceof Error
          ? error.message
          : 'No se pudo cargar la meta más próxima.';
        this.isLoadingClosestGoal = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  getGoalColor(index: number): string {
    return this.chartColors[index % this.chartColors.length];
  }

  formatAmount(value: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(value);
  }

  onGoalFilterChange(): void {
    this.loadGoals();
  }

  openGoalModal(): void {
    this.selectedGoal = null;
    this.openGoalOptionsId = null;
    this.isGoalModalOpen = true;
  }

  editGoal(goal: GoalItem): void {
    this.selectedGoal = goal;
    this.openGoalOptionsId = null;
    this.isGoalModalOpen = true;
  }

  onGoalSaved(): void {
    this.isGoalModalOpen = false;
    this.selectedGoal = null;
    this.loadSummary();
    this.loadChartSummary();
    this.loadClosestGoal();
    this.loadGoals();
  }

  closeGoalModal(): void {
    this.isGoalModalOpen = false;
    this.selectedGoal = null;
  }

  toggleGoalOptions(goalId: number): void {
    this.openGoalOptionsId = this.openGoalOptionsId === goalId ? null : goalId;
  }

  requestDeleteGoal(goal: GoalItem): void {
    if (this.isDeletingGoal) {
      return;
    }

    this.openGoalOptionsId = null;
    this.pendingDeleteGoal = goal;
    this.deleteGoalError = '';
  }

  confirmDeleteGoal(): void {
    const goal = this.pendingDeleteGoal;
    if (!goal || this.isDeletingGoal) {
      return;
    }

    this.isDeletingGoal = true;
    this.deleteGoalError = '';
    this.goalsService.deleteGoal(goal.id).subscribe({
      next: () => {
        this.isDeletingGoal = false;
        this.pendingDeleteGoal = null;
        this.loadSummary();
        this.loadChartSummary();
        this.loadClosestGoal();
        this.loadGoals();
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.deleteGoalError = error instanceof Error
          ? error.message
          : 'No se pudo eliminar la meta.';
        this.isDeletingGoal = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  cancelDeleteGoal(): void {
    if (!this.isDeletingGoal) {
      this.pendingDeleteGoal = null;
      this.deleteGoalError = '';
    }
  }

  loadGoals(): void {
    const requestId = ++this.goalsRequestId;
    this.isLoadingGoals = true;
    this.goalsLoadError = '';
    this.goals = [];
    this.goalsService.getGoals(this.select).subscribe({
      next: (goals) => {
        if (requestId !== this.goalsRequestId) {
          return;
        }

        this.goals = goals;
        this.isLoadingGoals = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        if (requestId !== this.goalsRequestId) {
          return;
        }

        this.goalsLoadError = error instanceof Error
          ? error.message
          : 'No se pudieron cargar las metas.';
        this.isLoadingGoals = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  getGoalProgress(goal: GoalItem): number {
    if (goal.targetAmount <= 0) {
      return 0;
    }

    return Math.min(100, Math.max(0, goal.currentAmount / goal.targetAmount * 100));
  }

  getGoalRemainingAmount(goal: GoalItem): number {
    return Math.max(0, goal.targetAmount - goal.currentAmount);
  }

  formatGoalDeadline(value: string): string {
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('es-CO', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(year, month - 1, day));
  }

  get goalListTitle(): string {
    if (this.select === 'active') {
      return 'Metas activas';
    }
    if (this.select === 'completed') {
      return 'Metas completadas';
    }
    return 'Todas las metas';
  }

}
