import { useState, useEffect, useRef, useCallback } from 'react';
import { getStoredSettings } from '../utils/settings';

interface VoiceRecognitionHook {
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  setTranscript: (text: string) => void;
  startListening: () => void;
  stopListening: () => void;
  resetTranscript: () => void;
  isSupported: boolean;
  error: string | null;
  browserNotice: string | null;
}

export function useSpeechRecognition(): VoiceRecognitionHook {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [browserNotice, setBrowserNotice] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const shouldListenRef = useRef(false);
  const networkErrorCountRef = useRef(0);

  const isSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window ||
      'webkitSpeechRecognition' in window ||
      'mozSpeechRecognition' in window ||
      'msSpeechRecognition' in window);

  // Check if browser is Brave or Firefox (which block Google Cloud speech endpoints)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isBrave = (navigator as any).brave && typeof (navigator as any).brave.isBrave === 'function';
      if (isBrave) {
        setBrowserNotice('Brave blocks Google Speech Services by default. For seamless voice input, use Google Chrome or Microsoft Edge.');
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    setIsListening(false);
    setInterimTranscript('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore already stopped errors
      }
    }
  }, []);

  const createRecognition = useCallback(() => {
    if (!isSupported) return null;

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition ||
      (window as any).mozSpeechRecognition ||
      (window as any).msSpeechRecognition;

    const recognition = new SpeechRecognition();
    const userSettings = getStoredSettings();

    // Use standard continuous speech recognition
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = userSettings.sttLanguage || 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
      networkErrorCountRef.current = 0;
    };

    recognition.onresult = (event: any) => {
      let finalChunk = '';
      let interimChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const item = event.results[i];
        const text = item[0].transcript;
        if (item.isFinal) {
          finalChunk += text + ' ';
        } else {
          interimChunk += text;
        }
      }

      if (finalChunk) {
        setTranscript((prev) => (prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()));
      }
      setInterimTranscript(interimChunk);
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition event error:', event.error);
      const err = event.error;

      if (err === 'not-allowed' || err === 'service-not-allowed') {
        shouldListenRef.current = false;
        setIsListening(false);
        setError('Microphone permission denied. Click the lock/tune icon in your browser address bar to allow microphone.');
      } else if (err === 'no-speech') {
        // Natural silence timeout - ignore, onend will handle if user still intends to speak
      } else if (err === 'network') {
        networkErrorCountRef.current += 1;
        shouldListenRef.current = false;
        setIsListening(false);

        // Check if running on Brave or blocked network
        const isBrave = (navigator as any).brave !== undefined;
        if (isBrave) {
          setError(
            'Brave browser blocks the speech recognition service by design. Please open Interview Copilot in Google Chrome or Microsoft Edge for voice input.'
          );
        } else {
          setError(
            'Speech recognition cloud endpoint was blocked by your browser, ad-blocker, or network. Please check your internet connection or use Google Chrome/Edge.'
          );
        }
      } else if (err === 'audio-capture') {
        shouldListenRef.current = false;
        setIsListening(false);
        setError('No microphone found. Please check your audio input device.');
      } else if (err === 'aborted') {
        // Intentionally aborted or user stopped
      } else {
        setError(`Voice input error (${err}). Please use Chrome/Edge or type your response.`);
      }
    };

    recognition.onend = () => {
      setInterimTranscript('');
      // Auto-restart if user still wants to listen and no fatal network error occurred
      if (shouldListenRef.current && networkErrorCountRef.current === 0) {
        try {
          recognition.start();
        } catch (e) {
          setIsListening(false);
          shouldListenRef.current = false;
        }
      } else {
        setIsListening(false);
      }
    };

    return recognition;
  }, [isSupported]);

  const startListening = useCallback(async () => {
    setError(null);
    if (!isSupported) {
      setError('Voice recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
      return;
    }

    // Try starting recognition directly without conflicting with audio stream
    shouldListenRef.current = true;
    networkErrorCountRef.current = 0;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {
        // ignore
      }
    }

    const recognition = createRecognition();
    if (!recognition) return;

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
    } catch (err: any) {
      console.warn('Initial recognition.start() failed:', err);
      // If recognition was already started or busy, restart cleanly
      try {
        recognition.stop();
        setTimeout(() => {
          if (shouldListenRef.current) {
            recognition.start();
            setIsListening(true);
          }
        }, 100);
      } catch (retryErr) {
        setError('Could not activate microphone recognition. Please try clicking again.');
        setIsListening(false);
        shouldListenRef.current = false;
      }
    }
  }, [isSupported, createRecognition]);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {
          // ignore
        }
      }
    };
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    setTranscript,
    startListening,
    stopListening,
    resetTranscript,
    isSupported,
    error,
    browserNotice,
  };
}

export function speakText(text: string, onEnd?: () => void, customRate?: number, customLang?: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  const userSettings = getStoredSettings();
  window.speechSynthesis.cancel(); // Stop any ongoing speech
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = customRate ?? userSettings.speechRate ?? 1.0;
  utterance.pitch = 1.0;
  utterance.lang = customLang ?? userSettings.sttLanguage ?? 'en-US';
  if (onEnd) {
    utterance.onend = onEnd;
  }
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
