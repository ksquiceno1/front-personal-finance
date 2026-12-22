import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export interface IContact {
  name: string;
  subject: string;
  email: string;
  message: string;
};

interface SettingsResponse {
  id: number;
  currency: string;
  format_money: 'standard' | 'financial';
  language: string;
}

export interface UserSettings {
  id: number;
  currency: string;
  formatMoney: 'standard' | 'financial';
  language: string;
}

export interface UserSettingsPayload {
  currency: string;
  formatMoney: 'standard' | 'financial';
}

export const CURRENCY_OPTIONS = [
  { code: 'COP', name: 'Peso colombiano' },
  { code: 'USD', name: 'Dólar estadounidense' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'Libra esterlina' },
  { code: 'CAD', name: 'Dólar canadiense' },
  { code: 'MXN', name: 'Peso mexicano' },
  { code: 'BRL', name: 'Real brasileño' },
  { code: 'ARS', name: 'Peso argentino' },
  { code: 'CLP', name: 'Peso chileno' },
  { code: 'PEN', name: 'Sol peruano' },
  { code: 'JPY', name: 'Yen japonés' },
] as const;

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly endpoint = 'http://localhost:8000/settings/';

  getSettings(): Observable<UserSettings> {
    return this.withAuthHeaders((headers) =>
      this.http.get<SettingsResponse>(this.endpoint, { headers }),
    ).pipe(
      map((settings) => this.mapSettings(settings)),
      catchError((error: unknown) =>
        this.handleError(error, 'No se pudieron cargar las preferencias.'),
      ),
    );
  }

  updateSettings(payload: UserSettingsPayload): Observable<UserSettings> {
    return this.withAuthHeaders((headers) =>
      this.http.patch<SettingsResponse>(
        this.endpoint,
        {
          currency: payload.currency,
          format_money: payload.formatMoney,
        },
        { headers },
      ),
    ).pipe(
      map((settings) => this.mapSettings(settings)),
      catchError((error: unknown) =>
        this.handleError(error, 'No se pudieron guardar las preferencias.'),
      ),
    );
  }

  private withAuthHeaders<T>(
    request: (headers: HttpHeaders) => Observable<T>,
  ): Observable<T> {
    const accessToken = this.authService.getAccessToken();
    if (!accessToken) {
      return throwError(() =>
        new Error('No hay una sesión activa. Inicia sesión para continuar.'),
      );
    }

    return request(new HttpHeaders({
      Authorization: `Bearer ${accessToken}`,
    }));
  }

  private mapSettings(settings: SettingsResponse): UserSettings {
    return {
      id: settings.id,
      currency: settings.currency,
      formatMoney: settings.format_money,
      language: settings.language,
    };
  }

  private handleError(
    error: unknown,
    fallbackMessage: string,
  ): Observable<never> {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return throwError(() =>
          new Error('No fue posible conectar con el servidor. Inténtalo de nuevo.'),
        );
      }

      const detail = error.error?.detail;
      const message = typeof detail === 'string'
        ? detail
        : `${fallbackMessage} (${error.status}).`;
      return throwError(() => new Error(message));
    }

    return throwError(() =>
      error instanceof Error ? error : new Error(fallbackMessage),
    );
  }


  send(data: IContact) {
    return this.http.post('https://ksquiceno1.pythonanywhere.com/api/contact/send-email/', data);
  }
}
