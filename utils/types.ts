export interface Timer {
  id: string;
  title: string;
  duration: number; // in seconds
  sound: 'none' | 'beep' | 'bell' | 'digital' | 'alarm'; // Expanded sound options
  repeatSound: boolean;
  onComplete: 'stop' | 'restart';
  scope: 'tab' | 'site';
  target: string; // if scope = tab, target = tab id, scope = site, target = hostname
  createdAt: number;
  
  // State
  status: 'running' | 'paused' | 'completed';
  endTime?: number; // timestamp when it should end if running
  remainingTime: number; // seconds remaining (used when paused)
}

export type CreateTimerDTO = Omit<Timer, 'id' | 'createdAt' | 'status' | 'endTime' | 'remainingTime'>;
