import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthenticationService } from '../../services/authentication.service';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './account.component.html',
  styleUrl: './account.component.css'
})
export class AccountComponent {
  isRegisterMode = false;
  displayName = '';
  emailAddress = '';
  password = '';
  errorMessage = '';
  isSubmitting = false;

  constructor(
    public readonly authenticationService: AuthenticationService,
    private readonly router: Router
  ) {}

  get hasMinimumLength(): boolean {
    return this.password.length >= 8;
  }

  get hasUppercaseLetter(): boolean {
    return /[A-Z]/.test(this.password);
  }

  get hasNumber(): boolean {
    return /[0-9]/.test(this.password);
  }

  get hasSymbol(): boolean {
    return /[^A-Za-z0-9]/.test(this.password);
  }

  get isPasswordStrong(): boolean {
    return (
      this.hasMinimumLength &&
      this.hasUppercaseLetter &&
      this.hasNumber &&
      this.hasSymbol
    );
  }

  toggleMode(): void {
    this.isRegisterMode = !this.isRegisterMode;
    this.errorMessage = '';
  }

  submitForm(): void {
    this.errorMessage = '';

    if (this.isRegisterMode && !this.isPasswordStrong) {
      this.errorMessage =
        'Password must be at least 8 characters and include an uppercase letter, a number, and a symbol.';
      return;
    }

    this.isSubmitting = true;

    if (this.isRegisterMode) {
      this.authenticationService
        .registerUser(this.displayName, this.emailAddress, this.password)
        .subscribe({
          next: () => {
            this.isSubmitting = false;
            this.router.navigate(['/dashboard']);
          },
          error: (httpError) => {
            this.isSubmitting = false;
            this.errorMessage = httpError?.error?.message || 'Unable to create account.';
          }
        });
    } else {
      this.authenticationService
        .loginUser(this.emailAddress, this.password)
        .subscribe({
          next: () => {
            this.isSubmitting = false;
            this.router.navigate(['/dashboard']);
          },
          error: (httpError) => {
            this.isSubmitting = false;
            this.errorMessage = httpError?.error?.message || 'Invalid email or password.';
          }
        });
    }
  }

  signOut(): void {
    this.authenticationService.logoutUser();
    this.displayName = '';
    this.emailAddress = '';
    this.password = '';
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }
}