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

  toggleMode(): void {
    this.isRegisterMode = !this.isRegisterMode;
    this.errorMessage = '';
  }

  submitForm(): void {
    this.errorMessage = '';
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