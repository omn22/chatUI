// ...existing code...
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

export interface User {
  id: number;
  fullname: string;
  username: string;
  email?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'https://localhost:7285/api/Auth';
  private currentUserSubject = new BehaviorSubject<User | null>(null);

  constructor(private http: HttpClient) {
    const saved = localStorage.getItem('currentUser') ?? sessionStorage.getItem('currentUser');
    if (saved) {
      try {
        this.currentUserSubject.next(JSON.parse(saved));
      } catch {
       
      }
    }
  }

  private saveUser(user: User, rememberMe: boolean) {
    if (rememberMe) {
      localStorage.setItem('currentUser', JSON.stringify(user));
      sessionStorage.removeItem('currentUser');
    } else {
      sessionStorage.setItem('currentUser', JSON.stringify(user));
      localStorage.removeItem('currentUser');
    }
    this.currentUserSubject.next(user);
  }

  private mapBackendUser(data: any, fallback?: string): User {
    // backend may return id and userNameOrEmail, or other fields
    const username = data?.userName ?? data?.username ?? data?.userNameOrEmail ?? fallback ?? '';
    const fullname = data?.fullName ?? data?.fullname ?? username;
    const id = data?.id ?? data?.userId ?? 0;
    const email = data?.email ?? (/\S+@\S+\.\S+/.test(username) ? username : '');
    return { id, fullname, username, email };
  }

  login(userNameOrEmail: string, password: string, rememberMe = false): Observable<User> {
    const payload = { UserNameOrEmail: userNameOrEmail, Password: password };

    return this.http.post<any>(`${this.apiUrl}/login`, payload).pipe(
      map(res => {
        if (res?.isSuccess === false) {
          throw new Error(res?.message || 'Login failed');
        }

        const data = res?.data ?? res;
        const user = this.mapBackendUser(data, userNameOrEmail);

        this.saveUser(user, rememberMe);
        return user;
      }),
      catchError(err => {
        console.error('AuthService.login error', err);
        return throwError(() => err);
      })
    );
  }

  signup(userData: {
    fullname: string;
    username: string;
    email: string;
    password: string;
  }): Observable<User> {
    return this.http.post<any>(this.apiUrl, userData).pipe(
      map(res => {
        if (res?.isSuccess === false) throw new Error(res?.message || 'Signup failed');
        const data = res?.data ?? res;
        const user = this.mapBackendUser(data, userData.fullname ?? userData.username);
        this.saveUser(user, false);
        return user;
      })
    );
  }

  getAllUsers(): Observable<User[]> {
    return this.http.get<any>(this.apiUrl).pipe(
      map(res => {
        const items = res?.data ?? res ?? [];
        const current = this.getCurrentUser();
        return (items as any[]).map((u, i) =>
          this.mapBackendUser(u, `user${i + 1}`)
        ).filter(u => u.id !== current?.id);
      })
    );
  }

  isLoggedIn(): boolean {
    return this.currentUserSubject.value !== null;
  }

  logout(): void {
    sessionStorage.removeItem('currentUser');
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  getCurrentUserObservable(): Observable<User | null> {
    return this.currentUserSubject.asObservable();
  }
}
