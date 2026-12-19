import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { AuthService } from './auth.service';

interface GoalsSummaryResponse {
  active_goals_count: number;
  total_saved: string;
  closest_goal: {
    name: string;
    percentage: string;
  } | null;
}

interface GoalsChartSummaryResponse {
  total_target_amount: string;
  goals: {
    name: string;
    percentage: string;
  }[];
}

interface ClosestGoalResponse {
  goal: {
    id: number;
    name: string;
    target_amount: string;
    current_amount: string;
    deadline: string;
    percentage: string;
  } | null;
}

interface GoalResponse {
  id: number;
  name: string;
  target_amount: string;
  current_amount: string;
  deadline: string;
}

export interface GoalsSummary {
  activeGoalsCount: number;
  totalSaved: number;
  closestGoal: {
    name: string;
    percentage: number;
  } | null;
}

export interface GoalsChartSummary {
  totalTargetAmount: number;
  goals: {
    name: string;
    percentage: number;
  }[];
}

export interface ClosestGoal {
  id: number;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  percentage: number;
}

export type GoalStatusFilter = 'active' | 'completed' | 'all';

export interface GoalItem {
  id: number;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
}

export interface GoalPayload {
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
}

@Injectable({ providedIn: 'root' })
export class GoalsService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly endpoint = 'http://localhost:8000/goals/summary/';

  getSummary(): Observable<GoalsSummary> {
    const accessToken = this.authService.getAccessToken();
    if (!accessToken) {
      return throwError(() =>
        new Error('No hay una sesión activa. Inicia sesión para continuar.'),
      );
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${accessToken}`,
    });

    return this.http.get<GoalsSummaryResponse>(this.endpoint, { headers }).pipe(
      map((response) => ({
        activeGoalsCount: response.active_goals_count,
        totalSaved: Number(response.total_saved),
        closestGoal: response.closest_goal
          ? {
              name: response.closest_goal.name,
              percentage: Number(response.closest_goal.percentage),
            }
          : null,
      })),
      catchError((error: unknown) =>
        this.handleError(error, 'No se pudo cargar el resumen de metas.'),
      ),
    );
  }

  getChartSummary(): Observable<GoalsChartSummary> {
    const accessToken = this.authService.getAccessToken();
    if (!accessToken) {
      return throwError(() =>
        new Error('No hay una sesión activa. Inicia sesión para continuar.'),
      );
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${accessToken}`,
    });

    return this.http.get<GoalsChartSummaryResponse>(
      'http://localhost:8000/goals/chart-summary/',
      { headers },
    ).pipe(
      map((response) => ({
        totalTargetAmount: Number(response.total_target_amount),
        goals: response.goals.map((goal) => ({
          name: goal.name,
          percentage: Number(goal.percentage),
        })),
      })),
      catchError((error: unknown) =>
        this.handleError(error, 'No se pudo cargar el gráfico de metas.'),
      ),
    );
  }

  getClosestGoal(): Observable<ClosestGoal | null> {
    const accessToken = this.authService.getAccessToken();
    if (!accessToken) {
      return throwError(() =>
        new Error('No hay una sesión activa. Inicia sesión para continuar.'),
      );
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${accessToken}`,
    });

    return this.http.get<ClosestGoalResponse>(
      'http://localhost:8000/goals/closest-to-completion/',
      { headers },
    ).pipe(
      map((response) => response.goal
        ? {
            id: response.goal.id,
            name: response.goal.name,
            targetAmount: Number(response.goal.target_amount),
            currentAmount: Number(response.goal.current_amount),
            deadline: response.goal.deadline,
            percentage: Number(response.goal.percentage),
          }
        : null),
      catchError((error: unknown) =>
        this.handleError(error, 'No se pudo cargar la meta más próxima.'),
      ),
    );
  }

  getGoals(status: GoalStatusFilter): Observable<GoalItem[]> {
    const accessToken = this.authService.getAccessToken();
    if (!accessToken) {
      return throwError(() =>
        new Error('No hay una sesión activa. Inicia sesión para continuar.'),
      );
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${accessToken}`,
    });
    const params = new HttpParams().set('status', status);

    return this.http.get<GoalResponse[]>('http://localhost:8000/goals/', {
      headers,
      params,
    }).pipe(
      map((goals) => goals.map((goal) => ({
        id: goal.id,
        name: goal.name,
        targetAmount: Number(goal.target_amount),
        currentAmount: Number(goal.current_amount),
        deadline: goal.deadline,
      }))),
      catchError((error: unknown) =>
        this.handleError(error, 'No se pudieron cargar las metas.'),
      ),
    );
  }

  createGoal(payload: GoalPayload): Observable<GoalItem> {
    const accessToken = this.authService.getAccessToken();
    if (!accessToken) {
      return throwError(() =>
        new Error('No hay una sesión activa. Inicia sesión para continuar.'),
      );
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${accessToken}`,
    });

    return this.http.post<GoalResponse>(
      'http://localhost:8000/goals/create/',
      {
        name: payload.name,
        target_amount: payload.targetAmount,
        current_amount: payload.currentAmount,
        deadline: payload.deadline,
      },
      { headers },
    ).pipe(
      map((goal) => ({
        id: goal.id,
        name: goal.name,
        targetAmount: Number(goal.target_amount),
        currentAmount: Number(goal.current_amount),
        deadline: goal.deadline,
      })),
      catchError((error: unknown) =>
        this.handleError(error, 'No se pudo crear la meta.'),
      ),
    );
  }

  updateGoal(id: number, payload: GoalPayload): Observable<GoalItem> {
    const accessToken = this.authService.getAccessToken();
    if (!accessToken) {
      return throwError(() =>
        new Error('No hay una sesión activa. Inicia sesión para continuar.'),
      );
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${accessToken}`,
    });

    return this.http.patch<GoalResponse>(
      `http://localhost:8000/goals/edit/${id}/`,
      {
        name: payload.name,
        target_amount: payload.targetAmount,
        current_amount: payload.currentAmount,
        deadline: payload.deadline,
      },
      { headers },
    ).pipe(
      map((goal) => ({
        id: goal.id,
        name: goal.name,
        targetAmount: Number(goal.target_amount),
        currentAmount: Number(goal.current_amount),
        deadline: goal.deadline,
      })),
      catchError((error: unknown) =>
        this.handleError(error, 'No se pudo actualizar la meta.'),
      ),
    );
  }

  deleteGoal(id: number): Observable<void> {
    const accessToken = this.authService.getAccessToken();
    if (!accessToken) {
      return throwError(() =>
        new Error('No hay una sesión activa. Inicia sesión para continuar.'),
      );
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${accessToken}`,
    });

    return this.http.delete<void>(
      `http://localhost:8000/goals/delete/${id}/`,
      { headers },
    ).pipe(
      catchError((error: unknown) =>
        this.handleError(error, 'No se pudo eliminar la meta.'),
      ),
    );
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
}
