import { Timer } from './types';

export const timersStorage = storage.defineItem<Timer[]>('local:timers', {
  defaultValue: [],
});

export const addTimer = async (timer: Timer) => {
  const current = await timersStorage.getValue();
  await timersStorage.setValue([...current, timer]);
};

export const updateTimer = async (updatedTimer: Timer) => {
  const current = await timersStorage.getValue();
  const next = current.map((t) => (t.id === updatedTimer.id ? updatedTimer : t));
  await timersStorage.setValue(next);
};

export const removeTimer = async (id: string) => {
  const current = await timersStorage.getValue();
  await timersStorage.setValue(current.filter((t) => t.id !== id));
};

