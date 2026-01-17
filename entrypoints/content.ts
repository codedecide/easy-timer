import { timersStorage, updateTimer, removeTimer } from '@/utils/storage';
import { Timer } from '@/utils/types';
import '@/assets/widget.css';
import '@/assets/widget-edit.css';

import { playSound } from '@/utils/sound';

export default defineContentScript({
  matches: ['<all_urls>'],
  cssInjectionMode: 'ui',
  
  async main(ctx) {
    const { currentTabIdentifier } = await browser.runtime.sendMessage('get-tab-identifier');

    const uiContainer = await createShadowRootUi(ctx, {
      name: 'easy-timer-root',
      position: 'inline',
      onMount: (uiContainer) => {
        // Wrapper for all timers
        const wrapper = document.createElement('div');
        wrapper.id = 'easy-timer-wrapper';
        uiContainer.append(wrapper);

        // State to track active timer widgets and their intervals
        const activeWidgets = new Map<string, { element: HTMLElement, interval: number, currentTimer: Timer, isEditing: boolean }>();

        const renderTimerWidget = (timer: Timer) => {
            // Check if widget already exists
            if (activeWidgets.has(timer.id)) {
                updateTimerWidget(timer);
                return;
            }

            const widget = document.createElement('div');
            widget.className = 'easy-timer-widget';
            widget.id = `timer-${timer.id}`;
            widget.innerHTML = `
                <span class="timer-title-badge">${timer.title || 'Timer'}</span>
                <button class="close-btn" title="Remove Timer">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
                <div class="timer-body">
                    <div class="timer-display">00:00:00</div>
                    <div class="timer-controls">
                        <button class="control-btn toggle-btn" title="${timer.status === 'running' ? 'Pause' : 'Start'}">
                            ${timer.status === 'running' 
                                ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>' 
                                : '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'
                            }
                        </button>
                        <button class="control-btn reset-btn" title="Reset">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                                <path d="M21 3v5h-5" />
                            </svg>
                        </button>
                        <button class="control-btn edit-btn" title="Edit Duration">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            `;

            // Make draggable
            makeDraggable(widget);

            // Event Listeners
            const closeBtn = widget.querySelector('.close-btn') as HTMLButtonElement;
            closeBtn.addEventListener('click', async () => {
                const currentData = activeWidgets.get(timer.id);
                if (currentData) {
                    await removeTimer(timer.id);
                }
            });

            const editBtn = widget.querySelector('.edit-btn') as HTMLButtonElement;
            editBtn.addEventListener('click', async () => {
                const currentData = activeWidgets.get(timer.id);
                if (!currentData) return;
                
                const { currentTimer, isEditing } = currentData;
                const display = widget.querySelector('.timer-display') as HTMLElement;
                const toggleButton = widget.querySelector('.toggle-btn') as HTMLButtonElement | null;
                const resetButton = widget.querySelector('.reset-btn') as HTMLButtonElement | null;

                if (!isEditing) {
                    // Enter Edit Mode
                    currentData.isEditing = true;
                    if (toggleButton) {
                        toggleButton.disabled = true;
                        toggleButton.style.visibility = 'hidden';
                    }
                    if (resetButton) {
                        resetButton.disabled = true;
                        resetButton.style.visibility = 'hidden';
                    }
                    let editRemainingSeconds = currentTimer.remainingTime;
                    // Pause if running
                    if (currentTimer.status === 'running') {
                        const now = Date.now();
                        const remaining = Math.max(0, Math.ceil(((currentTimer.endTime || now) - now) / 1000));
                        await updateTimer({ ...currentTimer, status: 'paused', remainingTime: remaining, endTime: undefined });
                        currentData.currentTimer = { ...currentTimer, status: 'paused', remainingTime: remaining, endTime: undefined };
                        editRemainingSeconds = remaining;
                    }

                    // Change display to input
                    const hours = Math.floor(editRemainingSeconds / 3600);
                    const minutes = Math.floor((editRemainingSeconds % 3600) / 60);
                    const seconds = editRemainingSeconds % 60;
                    
                    display.innerHTML = `
                        <div class="edit-time-inputs">
                            <input type="number" class="edit-input edit-h" value="${pad(hours)}" min="0" max="99">
                            <span>:</span>
                            <input type="number" class="edit-input edit-m" value="${pad(minutes)}" min="0" max="59">
                            <span>:</span>
                            <input type="number" class="edit-input edit-s" value="${pad(seconds)}" min="0" max="59">
                        </div>
                    `;
                    
                    // Stop event propagation for inputs to allow typing
                    const inputs = display.querySelectorAll('input');
                    inputs.forEach(input => {
                        input.addEventListener('mousedown', (e) => e.stopPropagation());
                        input.addEventListener('click', (e) => e.stopPropagation());
                        
                        // Input validation and auto-focus
                        input.addEventListener('input', (e) => {
                            const el = e.target as HTMLInputElement;
                            // Remove non-digits
                            el.value = el.value.replace(/\D/g, '');
                            // Limit to 2 digits
                            if (el.value.length > 2) el.value = el.value.slice(0, 2);
                            
                            // Validate max values for minutes and seconds
                            if (!el.classList.contains('edit-h')) {
                                const val = parseInt(el.value);
                                if (val > 59) el.value = '59';
                            }
                            
                            // Auto-focus next input if 2 digits entered
                            if (el.value.length === 2) {
                                const next = el.nextElementSibling?.nextElementSibling as HTMLInputElement; // Skip separator
                                if (next && next.tagName === 'INPUT') next.focus();
                            }
                        });
                        
                        // Auto-select content on focus
                        input.addEventListener('focus', (e) => {
                            (e.target as HTMLInputElement).select();
                        });
                    });
                    
                    // Focus hours input by default
                    const hInput = display.querySelector('.edit-h') as HTMLInputElement;
                    hInput?.focus();
                    
                    // Change icon to checkmark
                    editBtn.innerHTML = `
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                    `;
                    editBtn.title = "Save Time";
                    editBtn.classList.add('saving');

                } else {
                    // Save and Exit Edit Mode
                    const hInput = display.querySelector('.edit-h') as HTMLInputElement;
                    const mInput = display.querySelector('.edit-m') as HTMLInputElement;
                    const sInput = display.querySelector('.edit-s') as HTMLInputElement;
                    
                    const h = parseInt(hInput?.value || '0');
                    const m = parseInt(mInput?.value || '0');
                    const s = parseInt(sInput?.value || '0');
                    
                    const newDuration = h * 3600 + m * 60 + s;
                    
                    if (newDuration > 0) {
                        currentData.isEditing = false;
                        if (toggleButton) {
                            toggleButton.disabled = false;
                            toggleButton.style.visibility = '';
                        }
                        if (resetButton) {
                            resetButton.disabled = false;
                            resetButton.style.visibility = '';
                        }
                        // Reset icon
                        editBtn.innerHTML = `
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        `;
                        editBtn.title = "Edit Duration";
                        editBtn.classList.remove('saving');

                        // Update timer with new duration
                        await updateTimer({ 
                            ...currentTimer, 
                            duration: newDuration,
                            remainingTime: newDuration,
                            status: 'paused', // Keep paused after edit
                            endTime: undefined
                        });
                        
                        // Explicitly update currentTimer ref in widget data to avoid stale state
                        currentData.currentTimer = {
                            ...currentTimer,
                            duration: newDuration,
                            remainingTime: newDuration,
                            status: 'paused',
                            endTime: undefined
                        };
                        
                        // Force a visual update immediately
                        updateDisplay(currentData.currentTimer, widget);
                    } else {
                        // Invalid input, maybe visual shake? For now just stay in edit mode or alert
                        alert("Please enter a valid time");
                    }
                }
            });

            const toggleBtn = widget.querySelector('.toggle-btn') as HTMLButtonElement;
            toggleBtn.addEventListener('click', async () => {
                const currentData = activeWidgets.get(timer.id);
                if (!currentData) return;
                const currentTimer = currentData.currentTimer;

                if (currentTimer.status === 'running') {
                    // Pause
                    const now = Date.now();
                    const remaining = Math.max(0, Math.ceil(((currentTimer.endTime || now) - now) / 1000));
                    await updateTimer({ ...currentTimer, status: 'paused', remainingTime: remaining, endTime: undefined });
                } else {
                    // Resume
                    const endTime = Date.now() + (currentTimer.remainingTime * 1000);
                    await updateTimer({ ...currentTimer, status: 'running', endTime });
                }
            });

            const resetBtn = widget.querySelector('.reset-btn') as HTMLButtonElement;
            resetBtn.addEventListener('click', async () => {
                 const currentData = activeWidgets.get(timer.id);
                 if (!currentData) return;
                 const currentTimer = currentData.currentTimer;

                 const endTime = Date.now() + (currentTimer.duration * 1000);
                 await updateTimer({ ...currentTimer, status: 'running', remainingTime: currentTimer.duration, endTime });
            });

            wrapper.appendChild(widget);
            
            // Start interval for this widget
            const intervalId = window.setInterval(() => {
                const data = activeWidgets.get(timer.id);
                if (data) {
                    updateDisplay(data.currentTimer, widget);
                }
            }, 1000);
            
            activeWidgets.set(timer.id, { element: widget, interval: intervalId, currentTimer: timer, isEditing: false });
            
            // Initial update
            updateDisplay(timer, widget);
        };

        const updateTimerWidget = (timer: Timer) => {
            const widgetData = activeWidgets.get(timer.id);
            if (!widgetData) return;

            // Update current timer reference
            widgetData.currentTimer = timer;

            const { element } = widgetData;
            const toggleBtn = element.querySelector('.toggle-btn') as HTMLButtonElement;
            toggleBtn.innerHTML = timer.status === 'running' 
                ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>' 
                : '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
            toggleBtn.title = timer.status === 'running' ? 'Pause' : 'Start';
            
            // Update display immediately
            updateDisplay(timer, element);
        };

        const updateDisplay = (timer: Timer, widget: HTMLElement) => {
            const widgetData = activeWidgets.get(timer.id);
            // Skip update if editing
            if (widgetData?.isEditing) return;

            let remaining = timer.remainingTime;
            
            if (timer.status === 'running' && timer.endTime) {
                const now = Date.now();
                remaining = Math.max(0, Math.ceil((timer.endTime - now) / 1000));
                
                // Check for completion
                if (remaining <= 0 && timer.status === 'running') {
                    handleCompletion(timer);
                }
            }

            // Visual update
            const hours = Math.floor(remaining / 3600);
            const minutes = Math.floor((remaining % 3600) / 60);
            const seconds = remaining % 60;
            
            const display = widget.querySelector('.timer-display') as HTMLElement;
            display.textContent = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

            // Warning style
            if (remaining <= 10 && remaining > 0) {
                widget.classList.add('warning');
            } else {
                widget.classList.remove('warning');
            }
            
            if (remaining === 0) {
                 widget.classList.add('expired');
            } else {
                 widget.classList.remove('expired');
            }
        };
        
        const handleCompletion = async (timer: Timer) => {
             // Play sound
             if (timer.sound !== 'none') {
                 playSound(timer.sound, timer.repeatSound);
             }
             
             if (timer.onComplete === 'restart') {
                 const endTime = Date.now() + (timer.duration * 1000);
                 await updateTimer({ ...timer, endTime, remainingTime: timer.duration });
             } else {
                 await updateTimer({ ...timer, status: 'completed', remainingTime: 0 });
             }
        };

        // Watch storage
        timersStorage.watch(async (timers: Timer[]) => {
            if (!timers) return;

            // const currentUrl = window.location.href;
            const currentHostname = window.location.hostname;

            const relevantTimers = timers.filter((t: Timer) => {
                if (t.scope === 'tab') return t.target === currentTabIdentifier;
                return t.target === currentHostname;
            });

            // Remove widgets for deleted or irrelevant timers
            for (const [id, data] of activeWidgets) {
                if (!relevantTimers.find((t: Timer) => t.id === id)) {
                    clearInterval(data.interval);
                    data.element.remove();
                    activeWidgets.delete(id);
                }
            }

            // Create or update widgets
            relevantTimers.forEach(renderTimerWidget);
        });
        
        // Initial Load
        timersStorage.getValue().then((timers: Timer[]) => {
            //  const currentUrl = window.location.href;
             const currentHostname = window.location.hostname;
             
             timers.filter((t: Timer) => {
                if (t.scope === 'tab') return t.target === currentTabIdentifier;
                return t.target === currentHostname;
            }).forEach(renderTimerWidget);
        });

      },
    });
    
    // Register UI
    uiContainer.mount();
  },
});

function pad(num: number): string {
    return num.toString().padStart(2, '0');
}

function makeDraggable(element: HTMLElement) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    // Drag handle is now the title badge or the timer body
    const badge = element.querySelector('.timer-title-badge') as HTMLElement;
    const body = element.querySelector('.timer-body') as HTMLElement;
    
    if (badge) badge.onmousedown = dragMouseDown;
    if (body) body.onmousedown = dragMouseDown;

    function dragMouseDown(e: MouseEvent) {
        // Prevent drag if clicking buttons
        if ((e.target as HTMLElement).closest('button')) return;

        e.preventDefault();
        
        // Disable transition during drag to prevent lag/jumping
        element.style.transition = 'none';

        // Before starting drag, convert current position to explicit left/top
        // and remove right/bottom constraints to prevent layout conflicts
        const rect = element.getBoundingClientRect();
        
        // Reset right positioning if it exists, so left positioning takes over smoothly
        element.style.right = 'auto';
        element.style.left = rect.left + 'px';
        element.style.top = rect.top + 'px';

        pos3 = e.clientX;
        pos4 = e.clientY;
        document.onmouseup = closeDragElement;
        document.onmousemove = elementDrag;
    }

    function elementDrag(e: MouseEvent) {
        e.preventDefault();
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;
        element.style.top = (element.offsetTop - pos2) + "px";
        element.style.left = (element.offsetLeft - pos1) + "px";
    }

    function closeDragElement() {
        document.onmouseup = null;
        document.onmousemove = null;
        // Restore transition
        element.style.transition = '';
    }
}
