import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ClosestGoal,
  GoalItem,
  GoalsChartSummary,
  GoalsService,
  GoalsSummary,
} from './goals.service';

describe('GoalsService', () => {
  let service: GoalsService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('personal-finance-access-token', 'test-token');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(GoalsService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.removeItem('personal-finance-access-token');
  });

  it('loads the authenticated summary and maps its values', () => {
    let result: GoalsSummary | undefined;
    service.getSummary().subscribe((summary) => {
      result = summary;
    });

    const request = httpTestingController.expectOne('http://localhost:8000/goals/summary/');
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({
      active_goals_count: 2,
      total_saved: '1750.50',
      closest_goal: { name: 'Fondo de emergencia', percentage: '87.50' },
    });

    expect(result).toEqual({
      activeGoalsCount: 2,
      totalSaved: 1750.5,
      closestGoal: { name: 'Fondo de emergencia', percentage: 87.5 },
    });
  });

  it('maps an empty closest goal as null', () => {
    let closestGoal: unknown;
    service.getSummary().subscribe((summary) => {
      closestGoal = summary.closestGoal;
    });

    httpTestingController.expectOne('http://localhost:8000/goals/summary/').flush({
      active_goals_count: 0,
      total_saved: '0.00',
      closest_goal: null,
    });

    expect(closestGoal).toBeNull();
  });

  it('loads the chart summary and maps target values and percentages', () => {
    let result: GoalsChartSummary | undefined;
    service.getChartSummary().subscribe((summary) => {
      result = summary;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:8000/goals/chart-summary/',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({
      total_target_amount: '3000.00',
      goals: [
        { name: 'Fondo de emergencia', percentage: '33.33' },
        { name: 'Viaje', percentage: '66.67' },
      ],
    });

    expect(result).toEqual({
      totalTargetAmount: 3000,
      goals: [
        { name: 'Fondo de emergencia', percentage: 33.33 },
        { name: 'Viaje', percentage: 66.67 },
      ],
    });
  });

  it('loads the closest goal and maps its progress values', () => {
    let result: ClosestGoal | null | undefined;
    service.getClosestGoal().subscribe((goal) => {
      result = goal;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:8000/goals/closest-to-completion/',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({
      goal: {
        id: 8,
        name: 'Fondo de emergencia',
        target_amount: '1000.00',
        current_amount: '900.00',
        deadline: '2027-05-01',
        percentage: '90.00',
      },
    });

    expect(result).toEqual({
      id: 8,
      name: 'Fondo de emergencia',
      targetAmount: 1000,
      currentAmount: 900,
      deadline: '2027-05-01',
      percentage: 90,
    });
  });

  it('maps an empty closest goal as null', () => {
    let result: ClosestGoal | null | undefined;
    service.getClosestGoal().subscribe((goal) => {
      result = goal;
    });

    httpTestingController.expectOne(
      'http://localhost:8000/goals/closest-to-completion/',
    ).flush({ goal: null });

    expect(result).toBeNull();
  });

  it('loads goals using the selected status and maps goal values', () => {
    let result: GoalItem[] | undefined;
    service.getGoals('active').subscribe((goals) => {
      result = goals;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:8000/goals/?status=active',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush([{
      id: 7,
      name: 'Fondo de emergencia',
      target_amount: '1000.00',
      current_amount: '750.00',
      deadline: '2027-05-01',
    }]);

    expect(result).toEqual([{
      id: 7,
      name: 'Fondo de emergencia',
      targetAmount: 1000,
      currentAmount: 750,
      deadline: '2027-05-01',
    }]);
  });

  it('creates a goal and maps the created goal response', () => {
    let result: GoalItem | undefined;
    service.createGoal({
      name: 'Fondo de emergencia',
      targetAmount: 1000,
      currentAmount: 250,
      deadline: '2027-05-01',
    }).subscribe((goal) => {
      result = goal;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:8000/goals/create/',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    expect(request.request.body).toEqual({
      name: 'Fondo de emergencia',
      target_amount: 1000,
      current_amount: 250,
      deadline: '2027-05-01',
    });
    request.flush({
      id: 8,
      name: 'Fondo de emergencia',
      target_amount: '1000.00',
      current_amount: '250.00',
      deadline: '2027-05-01',
    });

    expect(result).toEqual({
      id: 8,
      name: 'Fondo de emergencia',
      targetAmount: 1000,
      currentAmount: 250,
      deadline: '2027-05-01',
    });
  });

  it('updates a goal through the edit endpoint and maps the response', () => {
    let result: GoalItem | undefined;
    service.updateGoal(8, {
      name: 'Viaje',
      targetAmount: 2000,
      currentAmount: 500,
      deadline: '2027-08-15',
    }).subscribe((goal) => {
      result = goal;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:8000/goals/edit/8/',
    );
    expect(request.request.method).toBe('PATCH');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    expect(request.request.body).toEqual({
      name: 'Viaje',
      target_amount: 2000,
      current_amount: 500,
      deadline: '2027-08-15',
    });
    request.flush({
      id: 8,
      name: 'Viaje',
      target_amount: '2000.00',
      current_amount: '500.00',
      deadline: '2027-08-15',
    });

    expect(result).toEqual({
      id: 8,
      name: 'Viaje',
      targetAmount: 2000,
      currentAmount: 500,
      deadline: '2027-08-15',
    });
  });

  it('deletes a goal through the delete endpoint', () => {
    let completed = false;
    service.deleteGoal(8).subscribe(() => {
      completed = true;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:8000/goals/delete/8/',
    );
    expect(request.request.method).toBe('DELETE');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush(null);

    expect(completed).toBe(true);
  });
});
