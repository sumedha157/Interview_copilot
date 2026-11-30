export interface AppSettings {
  // General & Interview Preferences
  defaultJobRole: string;
  defaultCategory: string;
  defaultDifficulty: string;
  defaultQuestionCount: number;
  defaultDurationMinutes: number;
  interviewerPersona: 'supportive' | 'standard' | 'strict';
  showRealtimeHints: boolean;

  // Voice & Audio Settings
  ttsEnabled: boolean;
  speechRate: number;
  sttLanguage: string;
  soundEffects: boolean;

  // AI & Evaluation Settings
  preferredModel: string;
  evaluationRigor: 'lenient' | 'standard' | 'strict';
  autoAdvanceQuestions: boolean;

  // Notifications
  dailyReminder: boolean;
  streakAlerts: boolean;
}

const SETTINGS_KEY = 'interview_copilot_app_settings';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  defaultJobRole: 'Full Stack Developer',
  defaultCategory: 'Technical',
  defaultDifficulty: 'Intermediate',
  defaultQuestionCount: 5,
  defaultDurationMinutes: 30,
  interviewerPersona: 'standard',
  showRealtimeHints: true,

  ttsEnabled: true,
  speechRate: 1.0,
  sttLanguage: 'en-US',
  soundEffects: true,

  preferredModel: 'gemini-3.5-flash-lite',
  evaluationRigor: 'standard',
  autoAdvanceQuestions: false,

  dailyReminder: true,
  streakAlerts: true,
};

export function getStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_APP_SETTINGS;
    return { ...DEFAULT_APP_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export function saveStoredSettings(settings: Partial<AppSettings>): AppSettings {
  try {
    const current = getStoredSettings();
    const updated = { ...current, ...settings };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}
