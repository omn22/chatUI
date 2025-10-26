import { AfterViewChecked, Component, OnDestroy, OnInit,ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { ChatService, ChatMessage } from '../chat-service';
import { AuthService, User } from '../auth-service';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './chat.html',
  styleUrls: ['./chat.css']
})
export class ChatComponent implements OnInit, OnDestroy ,AfterViewChecked{
  @ViewChild('messagesContainer') messagesContainer!: ElementRef;
  peerId!: number;
  chatId!: number;
  peerName?: string;
  me?: User | null;
  text = '';
  messages: ChatMessage[] = [];
  sub?: Subscription;

ngAfterViewChecked() {
    this.scrollToBottom();
  }

  private scrollToBottom(): void {
    try {
      this.messagesContainer.nativeElement.scrollTop = 
        this.messagesContainer.nativeElement.scrollHeight;
    } catch (err) { }
  }
  constructor(
    private route: ActivatedRoute,
    private chat: ChatService,
    private auth: AuthService
  ) {}
  
  async ngOnInit(): Promise<void> {

    this.peerId = Number(this.route.snapshot.queryParamMap.get('receiverId'));
    this.chatId = Number(this.route.snapshot.paramMap.get('id')); 
    this.peerName = this.route.snapshot.queryParamMap.get('name') ?? undefined;
    this.me = this.auth.getCurrentUser();

   this.chat.messages$.subscribe(msgs => {
    console.log('Messages received in component:', msgs);
    this.messages = msgs;});
    await this.chat.startConnection();

    const chatObj = await this.chat.loadChatHistory(this.chatId);

    if (!this.peerName) {
      const otherId = chatObj.userAId === this.me?.id ? chatObj.userBId : chatObj.userAId;
      this.peerName = 'User ' + otherId;
    }
  }

  async send(): Promise<void> {
    if (!this.text.trim() || !this.me) return;

    const message: ChatMessage = {
      senderId: this.me.id,
      receiverId: this.peerId,
      message: this.text.trim(),
      sentAt: new Date().toISOString()
    };

    this.messages.push(message);
    const oldText = this.text;
    this.text = '';
   setTimeout(() => this.scrollToBottom(), 0);
    try {
      await this.chat.sendMessage(message);
    } catch {
      console.error('Message failed to send');
      this.text = oldText;
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}
