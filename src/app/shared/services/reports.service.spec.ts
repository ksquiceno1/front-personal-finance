import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ReportExpensesByCategory,
  ReportsService,
  UserDataExport,
} from './reports.service';

describe('ReportsService', () => {
  let service: ReportsService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('personal-finance-access-token', 'test-token');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReportsService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.removeItem('personal-finance-access-token');
  });

  it('loads and maps expenses grouped by category for the selected date range', () => {
    let result: ReportExpensesByCategory | undefined;
    service.getExpensesByCategory('2026-04-01', '2026-04-30').subscribe((response) => {
      result = response;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:8000/reports/expenses-by-category/?start_date=2026-04-01&end_date=2026-04-30',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({
      total_expenses: '100.00',
      categories: [
        { name: 'Comida', amount: '60.00', percentage: '60.00' },
        { name: 'Transporte', amount: '40.00', percentage: '40.00' },
      ],
    });

    expect(result).toEqual({
      totalExpenses: 100,
      categories: [
        { name: 'Comida', amount: 60, percentage: 60 },
        { name: 'Transporte', amount: 40, percentage: 40 },
      ],
    });
  });

  it('loads and maps all authenticated user data for export', () => {
    let result: UserDataExport | undefined;
    service.getUserDataExport().subscribe((response) => {
      result = response;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:8000/reports/user-data-export/',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({
      profile: {
        id: 1,
        username: 'ana',
        email: 'ana@example.com',
        date_joined: '2026-01-01T00:00:00Z',
      },
      settings: {
        currency: 'COP',
        format_money: 'standard',
        language: 'es',
      },
      categories: [{
        id: 2,
        name: 'Food',
        icon: 'fork',
        description: 'Food expenses',
      }],
      transactions: [{
        id: 3,
        date: '2026-12-01T12:00:00Z',
        amount: '125.50',
        type: 'expense',
        description: 'Groceries',
        category_id: 2,
        category_name: 'Food',
      }],
      budgets: [{
        id: 4,
        category_id: 2,
        category_name: 'Food',
        amount: '500.00',
        expended: '125.50',
        available: '374.50',
        start_date: '2026-12-01',
        end_date: '2026-12-31',
      }],
      goals: [{
        id: 5,
        name: 'Emergency fund',
        target_amount: '1000.00',
        current_amount: '400.00',
        deadline: '2027-06-01',
      }],
    });

    expect(result).toEqual({
      profile: {
        id: 1,
        username: 'ana',
        email: 'ana@example.com',
        dateJoined: '2026-01-01T00:00:00Z',
      },
      settings: {
        currency: 'COP',
        formatMoney: 'standard',
        language: 'es',
      },
      categories: [{
        id: 2,
        name: 'Food',
        icon: 'fork',
        description: 'Food expenses',
      }],
      transactions: [{
        id: 3,
        date: '2026-12-01T12:00:00Z',
        amount: 125.5,
        type: 'expense',
        description: 'Groceries',
        categoryId: 2,
        categoryName: 'Food',
      }],
      budgets: [{
        id: 4,
        categoryId: 2,
        categoryName: 'Food',
        amount: 500,
        expended: 125.5,
        available: 374.5,
        startDate: '2026-12-01',
        endDate: '2026-12-31',
      }],
      goals: [{
        id: 5,
        name: 'Emergency fund',
        targetAmount: 1000,
        currentAmount: 400,
        deadline: '2027-06-01',
      }],
    });
  });
});
