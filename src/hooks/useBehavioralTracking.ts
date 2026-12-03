import { useCallback, useEffect, useRef, useState } from 'react';
import { BehavioralEvent, EventType, SeverityLevel, ExamProctoringSettings, DEFAULT_PROCTORING_SETTINGS } from '@/types';

interface TrackingConfig {
  sessionId: string;
  userId: string;
  enabled: boolean;
  proctoringSettings?: ExamProctoringSettings;
}

interface TrackingStats {
  tabSwitches: number;
  copyAttempts: number;
  pasteAttempts: number;
  rightClicks: number;
  fullscreenExits: number;
  totalKeystrokes: number;
  lastActivityTime: number;
}

export const useBehavioralTracking = (config: TrackingConfig) => {
  const { sessionId, userId, enabled, proctoringSettings = DEFAULT_PROCTORING_SETTINGS } = config;
  const [events, setEvents] = useState<BehavioralEvent[]>([]);
  const [riskScore, setRiskScore] = useState(0);
  const statsRef = useRef<TrackingStats>({
    tabSwitches: 0,
    copyAttempts: 0,
    pasteAttempts: 0,
    rightClicks: 0,
    fullscreenExits: 0,
    totalKeystrokes: 0,
    lastActivityTime: Date.now(),
  });
  
  const keystrokeTimestamps = useRef<number[]>([]);
  const mouseIdleTimer = useRef<NodeJS.Timeout | null>(null);
  const keyboardIdleTimer = useRef<NodeJS.Timeout | null>(null);

  const getEventConfig = useCallback((eventType: EventType) => {
    const trackableEvents: (keyof ExamProctoringSettings)[] = [
      'tab_switch', 'window_blur', 'fullscreen_exit', 'copy_attempt',
      'paste_attempt', 'right_click', 'keyboard_idle', 'mouse_idle', 'rapid_typing'
    ];
    
    if (trackableEvents.includes(eventType as keyof ExamProctoringSettings)) {
      return proctoringSettings[eventType as keyof ExamProctoringSettings];
    }
    return { enabled: true, severity: 'low' as SeverityLevel, scoreWeight: 0 };
  }, [proctoringSettings]);

  const addEvent = useCallback((eventType: EventType, details?: string) => {
    const eventConfig = getEventConfig(eventType);
    
    // Skip if this event type is disabled
    if (!eventConfig.enabled && eventType !== 'exam_started' && eventType !== 'exam_submitted') {
      return;
    }

    const newEvent: BehavioralEvent = {
      id: crypto.randomUUID(),
      sessionId,
      userId,
      timestamp: new Date(),
      eventType,
      severity: eventConfig.severity,
      details,
    };

    setEvents((prev) => [...prev, newEvent]);

    // Update risk score based on configured weight
    if (eventConfig.scoreWeight > 0) {
      setRiskScore((prev) => Math.min(100, prev + eventConfig.scoreWeight));
    }
  }, [sessionId, userId, getEventConfig]);

  // Tab switch / window blur detection
  useEffect(() => {
    if (!enabled) return;

    const handleVisibilityChange = () => {
      if (document.hidden && proctoringSettings.tab_switch.enabled) {
        statsRef.current.tabSwitches++;
        addEvent('tab_switch', `Tab switch #${statsRef.current.tabSwitches}`);
      }
    };

    const handleBlur = () => {
      if (proctoringSettings.window_blur.enabled) {
        addEvent('window_blur', 'Window lost focus');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [enabled, addEvent, proctoringSettings]);

  // Fullscreen exit detection
  useEffect(() => {
    if (!enabled) return;

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && proctoringSettings.fullscreen_exit.enabled) {
        statsRef.current.fullscreenExits++;
        addEvent('fullscreen_exit', `Exited fullscreen mode #${statsRef.current.fullscreenExits}`);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [enabled, addEvent, proctoringSettings]);

  // Copy/Paste prevention and detection
  useEffect(() => {
    if (!enabled) return;

    const handleCopy = (e: ClipboardEvent) => {
      if (proctoringSettings.copy_attempt.enabled) {
        e.preventDefault();
        statsRef.current.copyAttempts++;
        addEvent('copy_attempt', `Copy attempt #${statsRef.current.copyAttempts}`);
      }
    };

    const handlePaste = (e: ClipboardEvent) => {
      if (proctoringSettings.paste_attempt.enabled) {
        e.preventDefault();
        statsRef.current.pasteAttempts++;
        addEvent('paste_attempt', `Paste attempt #${statsRef.current.pasteAttempts}`);
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (proctoringSettings.right_click.enabled) {
        e.preventDefault();
        statsRef.current.rightClicks++;
        addEvent('right_click', `Right-click attempt #${statsRef.current.rightClicks}`);
      }
    };

    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [enabled, addEvent, proctoringSettings]);

  // Keyboard activity tracking
  useEffect(() => {
    if (!enabled) return;

    const handleKeydown = () => {
      const now = Date.now();
      statsRef.current.totalKeystrokes++;
      statsRef.current.lastActivityTime = now;
      keystrokeTimestamps.current.push(now);

      // Keep only last 10 keystrokes for typing speed calculation
      if (keystrokeTimestamps.current.length > 10) {
        keystrokeTimestamps.current.shift();
      }

      // Check for rapid typing (suspicious)
      if (keystrokeTimestamps.current.length >= 10 && proctoringSettings.rapid_typing.enabled) {
        const timeDiff = now - keystrokeTimestamps.current[0];
        const typingSpeed = 10 / (timeDiff / 1000); // keys per second
        if (typingSpeed > 15) {
          addEvent('rapid_typing', `Unusually rapid typing detected: ${typingSpeed.toFixed(1)} keys/sec`);
        }
      }

      // Reset keyboard idle timer
      if (keyboardIdleTimer.current) {
        clearTimeout(keyboardIdleTimer.current);
      }
      if (proctoringSettings.keyboard_idle.enabled) {
        keyboardIdleTimer.current = setTimeout(() => {
          addEvent('keyboard_idle', 'No keyboard activity for 2 minutes');
        }, 120000);
      }
    };

    document.addEventListener('keydown', handleKeydown);

    return () => {
      document.removeEventListener('keydown', handleKeydown);
      if (keyboardIdleTimer.current) {
        clearTimeout(keyboardIdleTimer.current);
      }
    };
  }, [enabled, addEvent, proctoringSettings]);

  // Mouse activity tracking
  useEffect(() => {
    if (!enabled) return;

    const handleMouseMove = () => {
      statsRef.current.lastActivityTime = Date.now();

      // Reset mouse idle timer
      if (mouseIdleTimer.current) {
        clearTimeout(mouseIdleTimer.current);
      }
      if (proctoringSettings.mouse_idle.enabled) {
        mouseIdleTimer.current = setTimeout(() => {
          addEvent('mouse_idle', 'No mouse activity for 2 minutes');
        }, 120000);
      }
    };

    document.addEventListener('mousemove', handleMouseMove);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      if (mouseIdleTimer.current) {
        clearTimeout(mouseIdleTimer.current);
      }
    };
  }, [enabled, addEvent, proctoringSettings]);

  const enterFullscreen = useCallback(async () => {
    try {
      await document.documentElement.requestFullscreen();
    } catch (error) {
      console.error('Failed to enter fullscreen:', error);
    }
  }, []);

  const getStats = useCallback(() => statsRef.current, []);

  const clearEvents = useCallback(() => {
    setEvents([]);
    setRiskScore(0);
    statsRef.current = {
      tabSwitches: 0,
      copyAttempts: 0,
      pasteAttempts: 0,
      rightClicks: 0,
      fullscreenExits: 0,
      totalKeystrokes: 0,
      lastActivityTime: Date.now(),
    };
  }, []);

  return {
    events,
    riskScore,
    addEvent,
    enterFullscreen,
    getStats,
    clearEvents,
  };
};
