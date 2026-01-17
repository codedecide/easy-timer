export function playSound(type: string, repeat: boolean) {
    // Simple beep implementation or use Audio API with assets
    // For now using a simple oscillator as it's self-contained
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    
    const ctx = new AudioContext();
    
    const play = () => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;
        
        switch (type) {
            case 'bell':
                osc.type = 'sine';
                osc.frequency.setValueAtTime(880, now); // A5
                gain.gain.setValueAtTime(0.5, now);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
                osc.start(now);
                osc.stop(now + 1.5);
                break;

            case 'digital':
                osc.type = 'square';
                osc.frequency.setValueAtTime(1200, now);
                osc.frequency.setValueAtTime(1600, now + 0.1);
                gain.gain.setValueAtTime(0.1, now);
                gain.gain.linearRampToValueAtTime(0.1, now + 0.2);
                gain.gain.linearRampToValueAtTime(0.0001, now + 0.21);
                osc.start(now);
                osc.stop(now + 0.25);
                break;

            case 'alarm':
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(600, now);
                osc.frequency.linearRampToValueAtTime(800, now + 0.5);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.linearRampToValueAtTime(0.2, now + 0.5);
                gain.gain.linearRampToValueAtTime(0.0001, now + 0.6);
                osc.start(now);
                osc.stop(now + 0.6);
                break;
                
            case 'beep':
            default:
                osc.type = 'sine';
                osc.frequency.value = 440;
                osc.start();
                gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.5);
                osc.stop(ctx.currentTime + 0.5);
                break;
        }
    };

    play();
    
    if (repeat) {
        let count = 0;
        const interval = setInterval(() => {
            play();
            count++;
            if (count > 5) clearInterval(interval); // Limit repeat to 5 times to avoid annoyance if tab is backgrounded
        }, 1000);
    }
}
