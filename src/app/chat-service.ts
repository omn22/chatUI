import { Injectable, OnDestroy } from '@angular/core';
import { HubConnection, HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr';
import { BehaviorSubject, firstValueFrom, map } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth-service';

export interface ChatMessage {
  chatId?: number;
  senderId?: number;
  receiverId: number;
  message: string;
  sentAt?: string;
}

export interface Chat {
  id: number;
  userAId: number;
  userBId: number;
  messages: ChatMessage[];
}
 export interface RequestResponse<T> {
  isSuccess: boolean;
  data: T;
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class ChatService implements OnDestroy {
  private hubUrl = 'https://localhost:7285/chathub';
  private apiBase = 'https://localhost:7285/api';
  private connection: HubConnection | null = null;
  private messagesSubject = new BehaviorSubject<ChatMessage[]>([]);
  messages$ = this.messagesSubject.asObservable();
  private currentChatId?: number;
  private starting = false;

  constructor(private http: HttpClient, private auth: AuthService) {}

  private async createConnection(): Promise<void> {
    const me = this.auth.getCurrentUser();
    const userId = me?.id;

    this.connection = new HubConnectionBuilder()
      .withUrl(`${this.hubUrl}?userId=${userId}`) //  نبعته في الكويري
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Information)
      .build();

    this.connection.on('ReceiveMessage', (msg: ChatMessage) => {
      const list = [...this.messagesSubject.value, msg];
      this.messagesSubject.next(list);
    });

    this.connection.onreconnected(() => {
      console.log('SignalR reconnected');
    });

    this.connection.onclose(err => {
      console.warn('SignalR connection closed', err);
      this.connection = null;
    });
  }

  async startConnection(): Promise<void> {
    if (this.connection && this.connection.state === HubConnectionState.Connected) {
      return;
    }

    if (this.starting) return;

    this.starting = true;
    try {
      if (!this.connection) await this.createConnection();
      await this.connection!.start();
      console.log(' SignalR connected', this.connection!.connectionId);
    } catch (err) {
      console.error('SignalR start failed', err);
      this.connection = null;
      throw err;
    } finally {
      this.starting = false;
    }
  }

  async sendMessage(message: ChatMessage): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      await this.startConnection();
    }

    try {
      await this.connection!.invoke('SendMessageToUser', message);
      console.log('Message sent:', message);
    } catch (err) {
      console.error('Failed to send message', err);
      throw err;
    }
  }

  isConnected(): boolean {
    return !!(this.connection && this.connection.state === HubConnectionState.Connected);
  }

  ngOnDestroy(): void {
    this.stopConnection();
  }

  private async stopConnection(): Promise<void> {
    if (!this.connection) return;
    try {
      await this.connection.stop();
    } catch {}
    this.connection = null;
    this.messagesSubject.next([]);
  }

  

  

async findOrCreateChat(userAId: number, userBId: number): Promise<number> {
  try {
    let existingChatId: number | null = null;

    //  نحاول نجيب الشات القديم
    try {
      const getUrl = `${this.apiBase}/Chat/get-chatId?userAId=${userAId}&userBId=${userBId}`;
      const getResponse = await firstValueFrom(
        this.http.get<RequestResponse<number>>(getUrl)
      );

      if (getResponse?.isSuccess && getResponse?.data) {
        existingChatId = getResponse.data;
      }
    } catch (innerError) {
      console.warn('No existing chat found, will create a new one...');
    }

    //  لو لقيناه نرجعه على طول
    if (existingChatId) {
      this.currentChatId = existingChatId;
      return this.currentChatId;
    }

    //  لو مفيش — نكرييت شات جديد
    const createUrl = `${this.apiBase}/Chat?userAId=${userAId}&userBId=${userBId}`;
    const createResponse = await firstValueFrom(
      this.http.post<RequestResponse<number>>(createUrl, {})
    );

    if (createResponse?.isSuccess && createResponse?.data) {
      this.currentChatId = createResponse.data;
      return this.currentChatId;
    } else {
      throw new Error('Failed to create chat');
    }
  } catch (error) {
    console.error('Error finding or creating chat:', error);
    throw error;
  }
}




  getChatById(chatId: number) {
    const url = `${this.apiBase}/Chat?Id=${chatId}`;
    return this.http.get<any>(url).pipe(
      map(res => {
        if (!res?.isSuccess) throw new Error(res?.message || 'Failed to load chat');
        const data = res.data ?? {};
        const chat: Chat = {
          id: data.id ?? 0,
          userAId: data.userAId ?? (data.userA?.id ?? 0),
          userBId: data.userBId ?? (data.userB?.id ?? 0),
          messages: (data.massages ?? []).map((m: any) => ({
            chatId: m.chatId ?? data.id ?? 0,
            senderId: m.senderId ?? (m.sender?.id ?? 0),
            receiverId: m.receiverId ?? (m.receiver?.id ?? 0),
            message: m.massageContant ?? m.message ?? '',
            sentAt: m.massageDate ?? m.createdAt ?? undefined
          })) as ChatMessage[]
        };
        return chat;
      })
    );
  }

 async loadChatHistory(peerId: number): Promise<any> {
  const response: any = await firstValueFrom(
    this.http.get(`${this.apiBase}/Chat?Id=${peerId}`)
  );

  if (response?.data?.massages) {
    console.log('Raw messages from API:', response.data.massages);
    const msgs = response.data.massages.map((m: any) => ({
      senderId: m.senderId,
      receiverId: m.receiverId,
      message: m.massageContant,
      sentAt: m.createdAt ?? new Date().toISOString()
    }));

    
    this.messagesSubject.next(msgs);
  }

  return response.data;
}
}
