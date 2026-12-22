import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '../shared/services/auth.service';
import { ChangePasswordModal } from '../shared/components/change-password-modal/change-password-modal';
import {
  SettingsService,
  UserSettingsPayload,
} from '../shared/services/settings.service';
import {
  ReportsService,
  UserDataExport,
} from '../shared/services/reports.service';
import { CurrencySettingsModal } from './components/currency-settings-modal/currency-settings-modal';
import { Settings } from './settings';

vi.mock('jszip', () => ({
  default: class {
    file(): void {}

    generateAsync(): Promise<Blob> {
      return Promise.resolve(new Blob(['zip'], { type: 'application/zip' }));
    }
  },
}));

describe('Settings', () => {
  let component: Settings;
  let fixture: ComponentFixture<Settings>;
  let authService: {
    getCurrentUser: ReturnType<typeof vi.fn>;
    changePassword: ReturnType<typeof vi.fn>;
    deleteData: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let settingsService: {
    getSettings: ReturnType<typeof vi.fn>;
    updateSettings: ReturnType<typeof vi.fn>;
    send: ReturnType<typeof vi.fn>;
  };
  let reportsService: {
    getUserDataExport: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authService = {
      getCurrentUser: vi.fn(() => of({
        id: 1,
        username: 'ana',
        email: 'ana@example.com',
      })),
      changePassword: vi.fn(() => of({
        message: 'Contraseña cambiada correctamente.',
      })),
      deleteData: vi.fn(() => of({
        message: 'Todos los datos del usuario fueron eliminados.',
        deleted: {
          transactions: 2,
          budgets: 1,
          goals: 3,
          settings: 1,
        },
      })),
      logout: vi.fn(() => of(undefined)),
    };
    settingsService = {
      getSettings: vi.fn(() => of({
        id: 2,
        currency: 'COP',
        formatMoney: 'standard',
        language: 'es',
      })),
      updateSettings: vi.fn((settings: UserSettingsPayload) => of({
        id: 2,
        ...settings,
        language: 'es',
      })),
      send: vi.fn(() => of(undefined)),
    };
    reportsService = {
      getUserDataExport: vi.fn(() => of({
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
        categories: [],
        transactions: [],
        budgets: [],
        goals: [],
      } satisfies UserDataExport)),
    };

    await TestBed.configureTestingModule({
      imports: [Settings],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: SettingsService, useValue: settingsService },
        { provide: ReportsService, useValue: reportsService },
        { provide: Router, useValue: { navigate: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Settings);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads the username and email from the authenticated user endpoint', () => {
    fixture.detectChanges();

    const account = fixture.nativeElement.querySelector('.account').textContent as string;
    expect(authService.getCurrentUser).toHaveBeenCalledOnce();
    expect(account).toContain('ana');
    expect(account).toContain('ana@example.com');
  });

  it('displays the saved currency and format', () => {
    fixture.detectChanges();

    const currencyCard = fixture.nativeElement.querySelector(
      '.section-1 .info-card:nth-child(2)',
    ) as HTMLElement;
    expect(settingsService.getSettings).toHaveBeenCalledOnce();
    expect(currencyCard.textContent).toContain('COP');
    expect(currencyCard.textContent).toContain('Peso colombiano');
    expect(currencyCard.textContent).toContain('Formato estándar');
  });

  it('opens the currency modal from the preference navigation and saves changes', () => {
    fixture.detectChanges();

    const navigationButton = fixture.nativeElement.querySelector(
      '.settings-action',
    ) as HTMLButtonElement;
    navigationButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();

    const modal = fixture.debugElement.query(
      By.directive(CurrencySettingsModal),
    ).componentInstance as CurrencySettingsModal;
    modal.form = { currency: 'EUR', formatMoney: 'financial' };
    modal.onSubmit();
    fixture.detectChanges();

    expect(settingsService.updateSettings).toHaveBeenCalledWith({
      currency: 'EUR',
      formatMoney: 'financial',
    });
    const currencyCard = fixture.nativeElement.querySelector(
      '.section-1 .info-card:nth-child(2)',
    ) as HTMLElement;
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    expect(currencyCard.textContent).toContain('EUR');
    expect(currencyCard.textContent).toContain('Euro');
    expect(currencyCard.textContent).toContain('Formato financiero');
  });

  it('opens the password modal and submits the change-password form', () => {
    fixture.detectChanges();

    const passwordLink = fixture.nativeElement.querySelector(
      '.nav a[href="#"]',
    ) as HTMLAnchorElement;
    passwordLink.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();

    const modal = fixture.debugElement.query(
      By.directive(ChangePasswordModal),
    ).componentInstance as ChangePasswordModal;
    modal.form = {
      currentPassword: 'Old-password-123',
      newPassword: 'A-new-secure-password-123',
      confirmPassword: 'A-new-secure-password-123',
    };
    modal.onSubmit();
    fixture.detectChanges();

    expect(authService.changePassword).toHaveBeenCalledWith({
      currentPassword: 'Old-password-123',
      newPassword: 'A-new-secure-password-123',
      confirmPassword: 'A-new-secure-password-123',
    });
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain(
      'Contraseña cambiada correctamente.',
    );
  });

  it('opens the contact support modal from the help link', () => {
    fixture.detectChanges();

    const contactLink = fixture.nativeElement.querySelector(
      '.contact-support-link',
    ) as HTMLAnchorElement;
    contactLink.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#contact-subject')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#contact-email')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#contact-message')).not.toBeNull();
  });

  it('sends the contact form with the application name', () => {
    fixture.detectChanges();

    component.onContactSubmitted({
      subject: 'Necesito ayuda',
      email: 'ana@example.com',
      message: 'Tengo una pregunta.',
    });

    expect(settingsService.send).toHaveBeenCalledWith({
      name: 'personal-finance',
      subject: 'Necesito ayuda',
      email: 'ana@example.com',
      message: 'Tengo una pregunta.',
    });
  });

  it('exports all user data as a ZIP archive', async () => {
    fixture.detectChanges();
    let downloadedBlob: Blob | undefined;
    const createObjectURL = vi.fn((blob: Blob) => {
      downloadedBlob = blob;
      return 'blob:user-data';
    });
    const revokeObjectURL = vi.fn();
    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });

    const exportLink = fixture.nativeElement.querySelector(
      '.export-data-link',
    ) as HTMLAnchorElement;
    expect(exportLink).not.toBeNull();
    component.exportUserData(new Event('click'));

    await vi.waitFor(() => {
      expect(createObjectURL).toHaveBeenCalledOnce();
    });

    expect(reportsService.getUserDataExport).toHaveBeenCalledOnce();
    expect(downloadedBlob?.type).toBe('application/zip');
    expect(anchorClickSpy).toHaveBeenCalledOnce();
    expect(component.dataExportError).toBe('');

    vi.unstubAllGlobals();
    anchorClickSpy.mockRestore();
  });

  it('deletes all user data from the settings link', () => {
    fixture.detectChanges();

    const deleteLink = fixture.nativeElement.querySelector(
      '.delete-data-link',
    ) as HTMLAnchorElement;
    deleteLink.click();
    fixture.detectChanges();

    expect(authService.deleteData).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).not.toBeNull();

    const confirmButton = fixture.nativeElement.querySelector(
      '.confirm-modal-action',
    ) as HTMLButtonElement;
    confirmButton.click();
    fixture.detectChanges();

    expect(authService.deleteData).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.textContent).toContain(
      'Todos los datos del usuario fueron eliminados.',
    );
  });
});
