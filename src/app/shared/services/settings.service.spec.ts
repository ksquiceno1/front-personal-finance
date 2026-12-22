import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SettingsService, UserSettings } from './settings.service';

describe('SettingsService', () => {
  let service: SettingsService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('personal-finance-access-token', 'test-token');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SettingsService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.removeItem('personal-finance-access-token');
  });

  it('loads the authenticated user settings', () => {
    let result: UserSettings | undefined;
    service.getSettings().subscribe((settings) => {
      result = settings;
    });

    const request = httpTestingController.expectOne('http://localhost:8000/settings/');
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({
      id: 3,
      currency: 'COP',
      format_money: 'standard',
      language: 'es',
    });

    expect(result).toEqual({
      id: 3,
      currency: 'COP',
      formatMoney: 'standard',
      language: 'es',
    });
  });

  it('updates the currency and money format', () => {
    let result: UserSettings | undefined;
    service.updateSettings({
      currency: 'EUR',
      formatMoney: 'financial',
    }).subscribe((settings) => {
      result = settings;
    });

    const request = httpTestingController.expectOne('http://localhost:8000/settings/');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    expect(request.request.body).toEqual({
      currency: 'EUR',
      format_money: 'financial',
    });
    request.flush({
      id: 3,
      currency: 'EUR',
      format_money: 'financial',
      language: 'es',
    });

    expect(result).toEqual({
      id: 3,
      currency: 'EUR',
      formatMoney: 'financial',
      language: 'es',
    });
  });

  it('sends a contact support message', () => {
    service.send({
      name: 'personal-finance',
      subject: 'Necesito ayuda',
      email: 'ana@example.com',
      message: 'Tengo una pregunta.',
    }).subscribe();

    const request = httpTestingController.expectOne(
      'https://ksquiceno1.pythonanywhere.com/api/contact/send-email/',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: 'personal-finance',
      subject: 'Necesito ayuda',
      email: 'ana@example.com',
      message: 'Tengo una pregunta.',
    });
    request.flush({});
  });
});
