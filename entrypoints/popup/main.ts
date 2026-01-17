import './style.css';
import './presets.css';
import { Timer } from '@/utils/types';
import { addTimer, timersStorage, removeTimer } from '@/utils/storage';
import { loadTarget } from '@/utils/tab';

const getElement = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const setupUI = async () => {
  const createBtn = getElement<HTMLButtonElement>('createBtn');
  const timerList = getElement<HTMLDivElement>('timerList');

  // Setup Presets
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      console.log('click preset button')
      const min = parseInt((e.target as HTMLElement).dataset.min || '0');
      const title = min === 25 ? '🍅Pomodoro' : `⚡ ${min} Minutes`;
      
      // Default settings for quick presets
      const duration = min * 60;
      const sound = 'beep';
      const repeatSound = true;
      const onComplete = 'stop';
      const scope = 'tab';

      // Create timer immediately
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      const tab = tabs[0];
    
      if (!tab?.url) {
          alert('Cannot create timer for this page');
          return;
      }

      const target = loadTarget(tab, scope);

      const newTimer: Timer = {
          id: crypto.randomUUID(),
          title,
          duration,
          sound,
          repeatSound,
          onComplete,
          scope,
          target,
          createdAt: Date.now(),
          status: 'running',
          remainingTime: duration,
          endTime: Date.now() + duration * 1000
      };

      await addTimer(newTimer);
      window.close();
    });
  });
  
  // Render list
  const renderTimers = async () => {
    const timers = await timersStorage.getValue();
    timerList.innerHTML = '';
    
    if (timers.length === 0) {
        timerList.innerHTML = '<p class="no-timers">No active timers</p>';
        return;
    }

    timers.forEach((timer: Timer) => {
      const item = document.createElement('div');
      item.className = 'timer-item';
      item.innerHTML = `
        <div class="timer-info">
            <span class="timer-name">${timer.title || 'Untitled'}</span>
            <span class="timer-target">${timer.scope === 'tab' ? 'Tab' : 'Site'}</span>
        </div>
        <button class="delete-btn" data-id="${timer.id}">×</button>
      `;
      timerList.appendChild(item);
    });

    // Add delete listeners
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = (e.target as HTMLElement).dataset.id;
        if (id) {
            await removeTimer(id);
            // renderTimers will be called by watch listener
        }
      });
    });
  };

  await renderTimers();
  // Listen for storage changes in case other tabs change it (though mainly popup driven)
  timersStorage.watch(renderTimers);

  createBtn.addEventListener('click', async () => {
    const title = getElement<HTMLInputElement>('title').value;
    const hours = parseInt(getElement<HTMLInputElement>('hours').value) || 0;
    const minutes = parseInt(getElement<HTMLInputElement>('minutes').value) || 0;
    const seconds = parseInt(getElement<HTMLInputElement>('seconds').value) || 0;
    const onComplete = getElement<HTMLSelectElement>('onComplete').value as 'stop' | 'restart';
    const sound = getElement<HTMLSelectElement>('sound').value as Timer['sound'];
    const repeatSound = getElement<HTMLInputElement>('repeatSound').checked;
    const scope = getElement<HTMLSelectElement>('scope').value as 'tab' | 'site';

    const duration = hours * 3600 + minutes * 60 + seconds;
    
    if (duration <= 0) {
        alert('Please set a duration greater than 0');
        return;
    }

    // Get current tab info
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    
    if (!tab?.url) {
        alert('Cannot create timer for this page');
        return;
    }

    const target = loadTarget(tab, scope);

    const newTimer: Timer = {
        id: crypto.randomUUID(),
        title,
        duration,
        sound,
        repeatSound,
        onComplete,
        scope,
        target,
        createdAt: Date.now(),
        status: 'running',
        remainingTime: duration,
        endTime: Date.now() + duration * 1000
    };

    await addTimer(newTimer);
    window.close(); // Close popup after creation
  });
};

setupUI();
