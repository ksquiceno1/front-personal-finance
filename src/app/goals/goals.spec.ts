import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { ChartDoughnutComponent } from '../shared/components/chart-doughnut/chart-doughnut.component';
import { GoalsService } from '../shared/services/goals.service';
import { Goals } from './goals';

@Component({
  selector: 'app-chart-doughnut',
  template: '',
  inputs: ['data', 'labels'],
})
class ChartDoughnutStub {}

describe('Goals', () => {
  let component: Goals;
  let fixture: ComponentFixture<Goals>;
  let goalsService: {
    getSummary: ReturnType<typeof vi.fn>;
    getChartSummary: ReturnType<typeof vi.fn>;
    getClosestGoal: ReturnType<typeof vi.fn>;
    getGoals: ReturnType<typeof vi.fn>;
    deleteGoal: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    goalsService = {
      getSummary: vi.fn(() => of({
        activeGoalsCount: 3,
        totalSaved: 245000,
        closestGoal: { name: 'Fondo de emergencia', percentage: 82.5 },
      })),
      getChartSummary: vi.fn(() => of({
        totalTargetAmount: 3000000,
        goals: [
          { name: 'Fondo de emergencia', percentage: 33.33 },
          { name: 'Viaje', percentage: 66.67 },
        ],
      })),
      getClosestGoal: vi.fn(() => of({
        id: 2,
        name: 'Viaje',
        targetAmount: 2000,
        currentAmount: 1800,
        deadline: '2027-06-15',
        percentage: 90,
      })),
      getGoals: vi.fn(() => of([{
        id: 1,
        name: 'Fondo de emergencia',
        targetAmount: 1000000,
        currentAmount: 700000,
        deadline: '2027-06-15',
      }])),
      deleteGoal: vi.fn(() => of(undefined)),
    };

    await TestBed.configureTestingModule({
      imports: [Goals],
      providers: [{ provide: GoalsService, useValue: goalsService }],
    }).overrideComponent(Goals, {
      remove: { imports: [ChartDoughnutComponent] },
      add: { imports: [ChartDoughnutStub] },
    }).compileComponents();

    fixture = TestBed.createComponent(Goals);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('displays the values from the goals summary', () => {
    const text = (fixture.nativeElement.textContent as string).replace(/\u00a0/g, ' ');

    expect(text).toContain('3');
    expect(text).toContain('$ 245.000');
    expect(text).toContain('Fondo de emergencia');
    expect(text).toContain('82.5%');
  });

  it('displays goal data and requests the selected status filter', () => {
    const text = (fixture.nativeElement.textContent as string).replace(/\u00a0/g, ' ');

    expect(text).toContain('Fondo de emergencia');
    expect(text).toContain('70%');
    expect(text).toContain('$ 700.000 de $ 1.000.000');
    expect(text).toContain('Faltan $ 300.000');
    expect(text).toContain('15 de jun de 2027');

    component.select = 'completed';
    component.onGoalFilterChange();

    expect(goalsService.getGoals).toHaveBeenLastCalledWith('completed');
    expect(component.goalListTitle).toBe('Metas completadas');
  });

  it('displays the chart data and a matching list of goals', () => {
    const partitions = fixture.nativeElement.querySelectorAll(
      '.details-chart .partition',
    );
    const chartText = fixture.nativeElement.querySelector(
      '.details-chart',
    ).textContent as string;
    const pageText = (fixture.nativeElement.textContent as string).replace(/\u00a0/g, ' ');

    expect(component.chartLabels).toEqual(['Fondo de emergencia', 'Viaje']);
    expect(component.dataSets[0].data).toEqual([33.33, 66.67]);
    expect(pageText).toContain('$ 3.000.000');
    expect(partitions).toHaveLength(2);
    expect(chartText).toContain('Fondo de emergencia');
    expect(chartText).toContain('33.33%');
    expect(chartText).toContain('Viaje');
    expect(chartText).toContain('66.67%');
  });

  it('displays the closest goal returned by the service', () => {
    const text = (
      fixture.nativeElement.querySelector('.card.next').textContent as string
    ).replace(/\u00a0/g, ' ');

    expect(text).toContain('Viaje');
    expect(text).toContain('90%');
    expect(text).toContain('$ 1.800 de $ 2.000');
    expect(text).toContain('Faltan $ 200');
    expect(text).toContain('15 de jun de 2027');
  });

  it('opens the goal form from the new goal button', () => {
    const newGoalButton = fixture.nativeElement.querySelector(
      '.header .button-primary',
    ) as HTMLButtonElement;

    newGoalButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it('opens the goal form with the selected goal for editing', () => {
    const optionsButton = fixture.nativeElement.querySelector(
      '.goal-options-button',
    ) as HTMLButtonElement;
    optionsButton.click();
    fixture.detectChanges();

    const editButton = fixture.nativeElement.querySelector(
      '.goal-options-menu button[role="menuitem"]',
    ) as HTMLButtonElement;
    editButton.click();
    fixture.detectChanges();

    const title = fixture.nativeElement.querySelector(
      '#goal-form-title',
    ) as HTMLElement;
    expect(component.selectedGoal).toEqual(component.goals[0]);
    expect(title.textContent).toContain('Editar meta');
  });

  it('confirms deletion and refreshes the goals data', () => {
    const optionsButton = fixture.nativeElement.querySelector(
      '.goal-options-button',
    ) as HTMLButtonElement;
    optionsButton.click();
    fixture.detectChanges();

    const deleteButton = fixture.nativeElement.querySelector(
      '.goal-options-menu button[role="menuitem"]:last-child',
    ) as HTMLButtonElement;
    deleteButton.click();
    fixture.detectChanges();

    const confirmButton = fixture.nativeElement.querySelector(
      '.confirm-modal-action',
    ) as HTMLButtonElement;
    confirmButton.click();
    fixture.detectChanges();

    expect(goalsService.deleteGoal).toHaveBeenCalledWith(1);
    expect(goalsService.getSummary).toHaveBeenCalledTimes(2);
    expect(goalsService.getChartSummary).toHaveBeenCalledTimes(2);
    expect(goalsService.getClosestGoal).toHaveBeenCalledTimes(2);
    expect(goalsService.getGoals).toHaveBeenCalledTimes(2);
    expect(component.pendingDeleteGoal).toBeNull();
  });
});
