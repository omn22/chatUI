import { Component, numberAttribute, OnInit } from '@angular/core';
import { CommonModule, NgStyle } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../auth-service';
import { ChatService } from '../chat-service';

interface User {
  id: number;
  fullname: string;
  username: string;
  email?: string;
}

@Component({
  selector: 'app-all-users',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './all-users.html',
  styleUrls: ['./all-users.css']
})
export class AllUsersComponent implements OnInit {
  users: User[] = [];
  loading = false;
  error = '';
  currentUser: User | null = null;
  constructor(private auth: AuthService, private router: Router,private Chatservice:ChatService) {
     this.currentUser = this.auth.getCurrentUser();
     console.log('Current user:', this.currentUser);
  }

  ngOnInit(): void {
    this.loadUsers();
  }


   logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  
  loadUsers(): void {
    this.loading = true;
    this.error = '';
    this.auth.getAllUsers().subscribe({
      next: (data) => {
        console.log('API users:', data);
        console.log('currentUser:', this.currentUser);
        this.users = (data || []).filter(u => u.username !== this.currentUser?.username);
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load users', err);
        this.error = 'Unable to load users. Try again later.';
        this.loading = false;
      }
    });
  }

  getInitials(name: string | undefined): string {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0,2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  startChat(user: User): void {
  console.log('Starting chat with ID:', user.id, this.currentUser?.id);
  this.Chatservice.findOrCreateChat(<number>this.currentUser?.id, user.id).then(chatId => {
    console.log('Chat found or created with ID:', chatId);
    
    // هنا بنبعت اسم الشخص مع الـ route
    this.router.navigate(
      ['/chat', chatId],
      { queryParams: { name: user.fullname, receiverId: user.id } }
    );
  }).catch(err => {
    console.error('Failed to start chat', err);
  });
  
 }
}