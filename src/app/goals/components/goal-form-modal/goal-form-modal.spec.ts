import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { GoalsService } from '../../../shared/services/goals.service';
import { GoalFormModal } from './goal-form-modal';

describe('GoalFormModal', () => {
  let component: GoalFormModal;
  let fixture: ComponentFixture<GoalFormModal>;
  let createGoal: ReturnType<typeof vi.fn>;
  let updateGoal: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    createGoal = vi.fn(() => of({
      id: 1,
      name: 'Fondo de emergencia',
      targetAmount: 1000,
      currentAmount: 100,
      deadline: '2027-01-01',
    }));
    updateGoal = vi.fn(() => of({
      id: 1,
      name: 'Fondo de emergencia',
      targetAmount: 1000,
      currentAmount: 100,
      deadline: '2027-01-01',
    }));

    await TestBed.configureTestingModule({
      imports: [GoalFormModal],
      providers: [{
        provide: GoalsService,
        useValue: { createGoal, updateGoal },
      }],
    }).compileComponents();

    fixture = TestBed.createComponent(GoalFormModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates a goal and emits the saved goal', () => {
    const saved = vi.fn();
    component.saved.subscribe(saved);
    component.form = {
      name: '  Fondo de emergencia  ',
      targetAmount: 1000,
      currentAmount: 100,
      deadline: '2027-01-01',
    };

    component.onSubmit();

    expect(createGoal).toHaveBeenCalledWith({
      name: 'Fondo de emergencia',
      targetAmount: 1000,
      currentAmount: 100,
      deadline: '2027-01-01',
    });
    expect(saved).toHaveBeenCalledWith({
      id: 1,
      name: 'Fondo de emergencia',
      targetAmount: 1000,
      currentAmount: 100,
      deadline: '2027-01-01',
    });
  });

  it('rejects invalid goal values without calling the service', () => {
    component.form.targetAmount = 0;

    component.onSubmit();

    expect(createGoal).not.toHaveBeenCalled();
    expect(component.saveError).toBe('Verifica el nombre, los montos y la fecha límite.');
  });

  it('prefills the form and updates an existing goal', () => {
    const editFixture = TestBed.createComponent(GoalFormModal);
    editFixture.componentRef.setInput('goal', {
      id: 1,
      name: 'Fondo de emergencia',
      targetAmount: 1000,
      currentAmount: 100,
      deadline: '2027-01-01',
    });
    editFixture.detectChanges();
    const editComponent = editFixture.componentInstance;

    expect(editComponent.form).toEqual({
      name: 'Fondo de emergencia',
      targetAmount: 1000,
      currentAmount: 100,
      deadline: '2027-01-01',
    });

    editComponent.form.name = 'Fondo actualizado';
    editComponent.onSubmit();

    expect(updateGoal).toHaveBeenCalledWith(1, {
      name: 'Fondo actualizado',
      targetAmount: 1000,
      currentAmount: 100,
      deadline: '2027-01-01',
    });
  });
});
