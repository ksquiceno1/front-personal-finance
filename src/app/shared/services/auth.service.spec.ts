import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('personal-finance-access-token', 'test-token');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.removeItem('personal-finance-access-token');
  });

  it('changes the password through the authenticated endpoint', () => {
    let result: { message: string } | undefined;
    service.changePassword({
      currentPassword: 'Old-password-123',
      newPassword: 'A-new-secure-password-123',
      confirmPassword: 'A-new-secure-password-123',
    }).subscribe((response) => {
      result = response;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:8000/auth/change-password/',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    expect(request.request.body).toEqual({
      current_password: 'Old-password-123',
      new_password: 'A-new-secure-password-123',
      confirm_password: 'A-new-secure-password-123',
    });
    request.flush({ message: 'Contraseña cambiada correctamente.' });

    expect(result).toEqual({
      message: 'Contraseña cambiada correctamente.',
    });
  });

  it('deletes all user data through the authenticated endpoint', () => {
    let result: {
      message: string;
      deleted: {
        transactions: number;
        budgets: number;
        goals: number;
        settings: number;
      };
    } | undefined;
    service.deleteData().subscribe((response) => {
      result = response;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:8000/auth/delete-data/',
    );
    expect(request.request.method).toBe('DELETE');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({
      message: 'Todos los datos del usuario fueron eliminados.',
      deleted: {
        transactions: 2,
        budgets: 1,
        goals: 3,
        settings: 1,
      },
    });

    expect(result).toEqual({
      message: 'Todos los datos del usuario fueron eliminados.',
      deleted: {
        transactions: 2,
        budgets: 1,
        goals: 3,
        settings: 1,
      },
    });
  });
});
