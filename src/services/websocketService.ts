// services/websocketService.ts
import { TrainingJob } from '../types';

class WebSocketService {
  private socket: WebSocket | null = null;
  private isConnected = false;
  private progressCallback: ((data: { progress: number; epoch: number; loss: number }) => void) | null = null;
  private logCallback: ((log: string) => void) | null = null;
  private statusCallback: ((status: string) => void) | null = null;

  connectToTraining(jobId: number) {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${wsProtocol}//${window.location.hostname}:8000/ws/training/${jobId}`;
    
    this.socket = new WebSocket(wsUrl);
    
    this.socket.onopen = () => {
      console.log('Connected to training WebSocket:', jobId);
      this.isConnected = true;
    };

    this.socket.onclose = () => {
      console.log('Disconnected from training WebSocket:', jobId);
      this.isConnected = false;
    };

    this.socket.onerror = (error) => {
      console.error('WebSocket connection error:', error);
    };
    
    this.socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleMessage(data);
      } catch (e) {
        console.error('Error parsing WebSocket message:', e);
      }
    };
  }

  private handleMessage(data: any) {
    const { type, data: payload } = data;
    
    // Trigger appropriate callbacks based on message type
    switch(type) {
      case 'progress':
        if (this.progressCallback) {
          this.progressCallback(payload);
        }
        break;
      case 'log':
        if (this.logCallback) {
          this.logCallback(payload.message);
        }
        break;
      case 'status':
        if (this.statusCallback) {
          this.statusCallback(payload.status);
        }
        break;
      default:
        console.warn('Unknown message type:', type);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.close();
      this.isConnected = false;
    }
  }

  subscribeToTrainingUpdates(
    jobId: number,
    onProgressUpdate: (data: { progress: number; epoch: number; loss: number }) => void,
    onLogMessage: (log: string) => void,
    onStatusChange: (status: string) => void
  ) {
    this.progressCallback = onProgressUpdate;
    this.logCallback = onLogMessage;
    this.statusCallback = onStatusChange;
    
    this.connectToTraining(jobId);
  }

  // Method to send messages to the server (if needed in the future)
  sendMessage(message: any) {
    if (this.socket && this.isConnected) {
      this.socket.send(JSON.stringify(message));
    } else {
      console.error('WebSocket not connected');
    }
  }
}

export default new WebSocketService();