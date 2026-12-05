import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface UserProfile {
  id: number;
  displayName: string;
  email: string;
  personalMantra?: string | null;
}

export interface AuthenticationResponse {
  status: string;
  token: string;
  user: UserProfile;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthenticationService {
  private readonly tokenStorageKey = 'creationEngineAuthenticationToken';
  private readonly userStorageKey = 'creationEngineCurrentUser';

  private readonly currentUserSignal = signal<UserProfile | null>(this.loadStoredUser());

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.currentUserSignal() !== null);

  constructor(private readonly httpClient: HttpClient) {}

  registerUser(displayName: string, email: string, password: string): Observable<AuthenticationResponse> {
    return this.httpClient
      .post<AuthenticationResponse>('/api/register_user', { displayName, email, password })
      .pipe(tap((response) => this.saveSession(response)));
  }

  loginUser(email: string, password: string): Observable<AuthenticationResponse> {
    return this.httpClient
      .post<AuthenticationResponse>('/api/login_user', { email, password })
      .pipe(tap((response) => this.saveSession(response)));
  }

  logoutUser(): void {
    localStorage.removeItem(this.tokenStorageKey);
    localStorage.removeItem(this.userStorageKey);
    this.currentUserSignal.set(null);
  }

  getAuthenticationToken(): string | null {
    return localStorage.getItem(this.tokenStorageKey);
  }

  private saveSession(response: AuthenticationResponse): void {
    if (response.token && response.user) {
      localStorage.setItem(this.tokenStorageKey, response.token);
      localStorage.setItem(this.userStorageKey, JSON.stringify(response.user));
      this.currentUserSignal.set(response.user);
    }
  }

  private loadStoredUser(): UserProfile | null {
    const storedUserJson = localStorage.getItem(this.userStorageKey);
    if (!storedUserJson) {
      return null;
    }
    try {
      return JSON.parse(storedUserJson) as UserProfile;
    } catch {
      return null;
    }
  }
}