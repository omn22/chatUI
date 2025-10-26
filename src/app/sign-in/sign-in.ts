import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../auth-service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-sign-in',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './sign-in.html',
  styleUrls: ['./sign-in.css']
})
export class SignInComponent {
  fullname = '';
  username = '';
  email = '';
  password = '';
  confirmPassword = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  onSubmit(): void {
    if (this.password !== this.confirmPassword) {
      return;
    }

    this.authService.signup({
      fullname: this.fullname,
      username: this.username,
      email: this.email,
      password: this.password
    }).subscribe({
      next: (user) => {
        console.log('Account created successfully', user);
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        console.error('Signup failed', error);
      }
    });
  }
}
