import { Routes } from '@angular/router';
import { LoginComponent } from './login/login';
import { SignInComponent } from './sign-in/sign-in';
import { HomeComponent } from './home/home';
import { AllUsersComponent } from './all-users/all-users';
import { ChatComponent } from './chat/chat';

export const routes: Routes = [
    { path: '', component: HomeComponent },
    { path: 'login', component: LoginComponent },
    { path: 'signup', component: SignInComponent },
    { path: 'users', component: AllUsersComponent },
     { path: 'chat/:id', component: ChatComponent },
    { path: '**', redirectTo: 'login' }
];