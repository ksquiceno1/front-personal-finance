import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import JSZip from 'jszip';
import { AuthService, AuthenticatedUser } from '../shared/services/auth.service';
import { ChangePasswordModal } from '../shared/components/change-password-modal/change-password-modal';
import { ConfirmDialogComponent } from '../shared/components/confirm-dialog/confirm-dialog.component';
import {
  CURRENCY_OPTIONS,
  SettingsService,
  UserSettings,
} from '../shared/services/settings.service';
import {
  ReportsService,
  UserDataExport,
} from '../shared/services/reports.service';
import { CurrencySettingsModal } from './components/currency-settings-modal/currency-settings-modal';
import {
  ContactSupportForm,
  ContactSupportModal,
} from './components/contact-support-modal/contact-support-modal';

@Component({
  selector: 'app-settings',
  imports: [
    CommonModule,
    ChangePasswordModal,
    ConfirmDialogComponent,
    ContactSupportModal,
    CurrencySettingsModal,
  ],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly settingsService = inject(SettingsService);
  private readonly reportsService = inject(ReportsService);
  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);

  isLoggingOut = false;
  logoutError = '';
  currentUser: AuthenticatedUser | null = null;
  isLoadingUser = true;
  userLoadError = '';
  userSettings: UserSettings | null = null;
  isLoadingSettings = true;
  settingsLoadError = '';
  isCurrencyModalOpen = false;
  isPasswordModalOpen = false;
  isContactSupportModalOpen = false;
  isSendingContact = false;
  contactSendError = '';
  passwordChangeSuccess = '';
  isExportingData = false;
  dataExportError = '';
  isDeletingData = false;
  isDeleteDataConfirmationOpen = false;
  dataDeleteError = '';
  dataDeleteSuccess = '';

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadSettings();
  }

  loadCurrentUser(): void {
    this.isLoadingUser = true;
    this.userLoadError = '';
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
      },
      error: (error: unknown) => {
        this.userLoadError = error instanceof Error
          ? error.message
          : 'No se pudo cargar la información del usuario.';
        this.isLoadingUser = false;
      },
      complete: () => {
        this.isLoadingUser = false;
      },
    });
  }

  loadSettings(): void {
    this.isLoadingSettings = true;
    this.settingsLoadError = '';
    this.settingsService.getSettings().subscribe({
      next: (settings) => {
        this.userSettings = settings;
      },
      error: (error: unknown) => {
        this.settingsLoadError = error instanceof Error
          ? error.message
          : 'No se pudieron cargar las preferencias de moneda.';
        this.isLoadingSettings = false;
      },
      complete: () => {
        this.isLoadingSettings = false;
      },
    });
  }

  openCurrencyModal(): void {
    if (this.userSettings && !this.isLoadingSettings) {
      this.isCurrencyModalOpen = true;
    }
  }

  onSettingsSaved(settings: UserSettings): void {
    this.userSettings = settings;
    this.isCurrencyModalOpen = false;
    this.settingsLoadError = '';
  }

  getCurrencyName(currencyCode: string): string {
    return CURRENCY_OPTIONS.find((currency) => currency.code === currencyCode)?.name
      ?? currencyCode;
  }

  get moneyFormatLabel(): string {
    return this.userSettings?.formatMoney === 'financial'
      ? 'Formato financiero'
      : 'Formato estándar';
  }

  openPasswordModal(event?: Event): void {
    event?.preventDefault();
    this.isPasswordModalOpen = true;
  }

  onPasswordChanged(): void {
    this.isPasswordModalOpen = false;
    this.passwordChangeSuccess = 'Contraseña cambiada correctamente.';
  }

  openContactSupportModal(event?: Event): void {
    event?.preventDefault();
    this.isContactSupportModalOpen = true;
  }

  onContactSubmitted(form: ContactSupportForm): void {
    if (this.isSendingContact) {
      return;
    }

    this.isSendingContact = true;
    this.contactSendError = '';
    this.settingsService.send({
      name: 'personal-finance',
      subject: form.subject,
      email: form.email,
      message: form.message,
    }).subscribe({
      next: () => {
        this.isSendingContact = false;
        this.isContactSupportModalOpen = false;
      },
      error: (error: unknown) => {
        this.contactSendError = error instanceof Error
          ? error.message
          : 'No se pudo enviar el mensaje.';
        this.isSendingContact = false;
      },
    });
  }

  exportUserData(event?: Event): void {
    event?.preventDefault();
    if (this.isExportingData) {
      return;
    }

    this.isExportingData = true;
    this.dataExportError = '';
    this.reportsService.getUserDataExport().subscribe({
      next: (data) => {
        void this.downloadUserData(data);
      },
      error: (error: unknown) => {
        this.dataExportError = error instanceof Error
          ? error.message
          : 'No se pudieron exportar los datos.';
        this.isExportingData = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  deleteUserData(event?: Event): void {
    event?.preventDefault();
    if (this.isDeletingData || this.isDeleteDataConfirmationOpen) {
      return;
    }

    this.isDeleteDataConfirmationOpen = true;
    this.dataDeleteError = '';
    this.dataDeleteSuccess = '';
  }

  confirmDeleteUserData(): void {
    if (this.isDeletingData || !this.isDeleteDataConfirmationOpen) {
      return;
    }

    this.isDeletingData = true;
    this.dataDeleteError = '';
    this.authService.deleteData().subscribe({
      next: (response) => {
        this.dataDeleteSuccess = response.message;
        this.isDeletingData = false;
        this.isDeleteDataConfirmationOpen = false;
      },
      error: (error: unknown) => {
        this.dataDeleteError = error instanceof Error
          ? error.message
          : 'No se pudieron eliminar los datos.';
        this.isDeletingData = false;
      },
    });
  }

  cancelDeleteUserData(): void {
    if (!this.isDeletingData) {
      this.isDeleteDataConfirmationOpen = false;
      this.dataDeleteError = '';
    }
  }

  private async downloadUserData(data: UserDataExport): Promise<void> {
    try {
      const zip = new JSZip();
      zip.file('perfil.csv', this.createCsv(
        ['id', 'username', 'email', 'date_joined'],
        [[
          data.profile.id,
          data.profile.username,
          data.profile.email,
          data.profile.dateJoined,
        ]],
      ));
      zip.file('preferencias.csv', this.createCsv(
        ['currency', 'format_money', 'language'],
        [[
          data.settings.currency,
          data.settings.formatMoney,
          data.settings.language,
        ]],
      ));
      zip.file('categorias.csv', this.createCsv(
        ['id', 'name', 'icon', 'description'],
        data.categories.map((category) => [
          category.id,
          category.name,
          category.icon,
          category.description,
        ]),
      ));
      zip.file('transacciones.csv', this.createCsv(
        [
          'id',
          'date',
          'amount',
          'type',
          'description',
          'category_id',
          'category_name',
        ],
        data.transactions.map((transaction) => [
          transaction.id,
          transaction.date,
          transaction.amount,
          transaction.type,
          transaction.description,
          transaction.categoryId,
          transaction.categoryName,
        ]),
      ));
      zip.file('presupuestos.csv', this.createCsv(
        [
          'id',
          'category_id',
          'category_name',
          'amount',
          'expended',
          'available',
          'start_date',
          'end_date',
        ],
        data.budgets.map((budget) => [
          budget.id,
          budget.categoryId,
          budget.categoryName,
          budget.amount,
          budget.expended,
          budget.available,
          budget.startDate,
          budget.endDate,
        ]),
      ));
      zip.file('metas.csv', this.createCsv(
        ['id', 'name', 'target_amount', 'current_amount', 'deadline'],
        data.goals.map((goal) => [
          goal.id,
          goal.name,
          goal.targetAmount,
          goal.currentAmount,
          goal.deadline,
        ]),
      ));
      zip.file('manifest.json', JSON.stringify({
        exported_at: new Date().toISOString(),
        format_version: 1,
        files: [
          'perfil.csv',
          'preferencias.csv',
          'categorias.csv',
          'transacciones.csv',
          'presupuestos.csv',
          'metas.csv',
        ],
      }, null, 2));

      const blob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
      });
      const objectUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = objectUrl;
      downloadLink.download = `mis-datos-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
    } catch (error: unknown) {
      this.dataExportError = error instanceof Error
        ? `No se pudo generar el archivo ZIP: ${error.message}`
        : 'No se pudo generar el archivo ZIP.';
    } finally {
      this.isExportingData = false;
      this.changeDetector.markForCheck();
    }
  }

  private createCsv(
    headers: string[],
    rows: (string | number)[][],
  ): string {
    const csv = [
      headers,
      ...rows,
    ].map((row) =>
      row.map((cell) => this.escapeCsvCell(cell)).join(','),
    ).join('\r\n');
    return `\uFEFF${csv}`;
  }

  private escapeCsvCell(value: string | number): string {
    const text = String(value);
    const safeText = typeof value === 'string' && /^[\s]*[=+\-@]/.test(text)
      ? `'${text}`
      : text;
    return `"${safeText.replace(/"/g, '""')}"`;
  }

  logout(): void {
    if (this.isLoggingOut) {
      return;
    }

    this.isLoggingOut = true;
    this.logoutError = '';
    this.authService.logout().subscribe({
      next: () => {
        void this.router.navigate(['/login']);
      },
      error: (error: unknown) => {
        this.logoutError = error instanceof Error
          ? error.message
          : 'No se pudo cerrar la sesión. Inténtalo de nuevo.';
        this.isLoggingOut = false;
      },
    });
  }
}
