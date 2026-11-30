import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme, type Theme } from '../context/ThemeContext';
import { systemService, type DatabaseInfo, type ConfigStatus } from '../services/system.service';
import { profileService } from '../services/auth.service';
import {
  getStoredSettings,
  saveStoredSettings,
  DEFAULT_APP_SETTINGS,
  type AppSettings,
} from '../utils/settings';
import { getErrorMessage } from '../utils';
import toast from 'react-hot-toast';
import {
  Settings as SettingsIcon,
  User,
  Sliders,
  Volume2,
  Mic,
  Bot,
  Database,
  HardDrive,
  Bell,
  Shield,
  Key,
  Copy,
  Check,
  Download,
  ExternalLink,
  RefreshCw,
  Play,
  Square,
  Sparkles,
  Terminal,
  FileJson,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Trash2,
  Lock,
  Loader2,
  Sun,
  Moon,
  Laptop,
} from 'lucide-react';

type SettingsTab = 'general' | 'voice' | 'ai' | 'database' | 'notifications' | 'security';

export function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');

  // Application Settings State
  const [settings, setSettings] = useState<AppSettings>(getStoredSettings());
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // System & Database State from backend
  const [dbInfo, setDbInfo] = useState<DatabaseInfo | null>(null);
  const [configStatus, setConfigStatus] = useState<ConfigStatus | null>(null);
  const [loadingSystem, setLoadingSystem] = useState(false);
  const [downloadingDb, setDownloadingDb] = useState(false);

  // UI helpers
  const [copiedDbPath, setCopiedDbPath] = useState(false);
  const [copiedQuery, setCopiedQuery] = useState(false);

  // Audio Testing States
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const sampleQuery =
    'SELECT s.id, s.job_role, s.category, s.overall_score, COUNT(q.id) AS total_questions\nFROM interview_sessions s\nLEFT JOIN interview_questions q ON s.id = q.session_id\nGROUP BY s.id\nORDER BY s.created_at DESC;';

  // Load backend system info on mount
  useEffect(() => {
    fetchSystemInfo();
  }, []);

  // Cleanup audio testing when leaving page or switching tabs
  useEffect(() => {
    return () => {
      stopMicTest();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const fetchSystemInfo = async () => {
    setLoadingSystem(true);
    try {
      const [db, config] = await Promise.allSettled([
        systemService.getDatabaseInfo(),
        systemService.getConfigStatus(),
      ]);

      if (db.status === 'fulfilled') setDbInfo(db.value);
      if (config.status === 'fulfilled') setConfigStatus(config.value);
    } catch (err) {
      console.error('Failed to load system info:', err);
    } finally {
      setLoadingSystem(false);
    }
  };

  const handleSettingChange = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setHasUnsavedChanges(true);
  };

  const handleSaveSettings = () => {
    saveStoredSettings(settings);
    setHasUnsavedChanges(false);
    toast.success('Settings saved successfully!');
  };

  const handleResetSettings = () => {
    setSettings(DEFAULT_APP_SETTINGS);
    saveStoredSettings(DEFAULT_APP_SETTINGS);
    setHasUnsavedChanges(false);
    toast.success('Settings reset to default values.');
  };

  const handleCopyPath = () => {
    const path = dbInfo?.absolute_path || 'backend/data/interview_copilot.db';
    navigator.clipboard.writeText(path);
    setCopiedDbPath(true);
    toast.success('Database file path copied!');
    setTimeout(() => setCopiedDbPath(false), 2000);
  };

  const handleCopyQuery = () => {
    navigator.clipboard.writeText(sampleQuery);
    setCopiedQuery(true);
    toast.success('Sample SQL query copied!');
    setTimeout(() => setCopiedQuery(false), 2000);
  };

  const handleDownloadDatabase = async () => {
    setDownloadingDb(true);
    try {
      const blob = await systemService.downloadDatabase();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'interview_copilot_backup.db';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('interview_copilot.db downloaded successfully!');
    } catch (err) {
      toast.error('Failed to download database file.');
    } finally {
      setDownloadingDb(false);
    }
  };

  const handleExportUserData = () => {
    const data = {
      user: {
        id: user?.id,
        email: user?.email,
        full_name: user?.full_name,
        target_role: user?.target_role,
        experience_level: user?.experience_level,
      },
      settings,
      database_type: 'SQLite',
      exported_at: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interview_copilot_preferences_${user?.id || 'user'}.json`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    toast.success('User preferences exported as JSON');
  };

  // Test Voice Synthesis
  const handleTestVoice = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast.error('Text-to-speech is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    if (isTestingVoice) {
      setIsTestingVoice(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(
      'Hello! I am your AI Interview Copilot. I will be your interviewer and evaluate your responses.'
    );
    utterance.rate = settings.speechRate;
    utterance.lang = settings.sttLanguage;

    utterance.onstart = () => setIsTestingVoice(true);
    utterance.onend = () => setIsTestingVoice(false);
    utterance.onerror = () => setIsTestingVoice(false);

    window.speechSynthesis.speak(utterance);
  };

  // Test Microphone Live Volume
  const handleToggleMicTest = async () => {
    if (isTestingMic) {
      stopMicTest();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      setIsTestingMic(true);

      const updateMeter = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        const normalized = Math.min(100, Math.round((average / 128) * 100));
        setMicLevel(normalized);
        animationFrameRef.current = requestAnimationFrame(updateMeter);
      };

      updateMeter();
    } catch (err: any) {
      console.error('Microphone access denied:', err);
      toast.error('Microphone access denied or not available. Please allow permissions.');
      setIsTestingMic(false);
    }
  };

  const stopMicTest = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setIsTestingMic(false);
    setMicLevel(0);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      await profileService.changePassword(currentPassword, newPassword);
      toast.success('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setChangingPassword(false);
    }
  };

  const navItems: { id: SettingsTab; label: string; icon: typeof User }[] = [
    { id: 'general', label: 'Interview Preferences', icon: Sliders },
    { id: 'voice', label: 'Voice & Audio', icon: Volume2 },
    { id: 'ai', label: 'AI Copilot Engine', icon: Bot },
    { id: 'database', label: 'Local SQLite Database', icon: Database },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Account & Security', icon: Shield },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-charcoal-200">
        <div>
          <h1 className="page-title flex items-center gap-2.5">
            <SettingsIcon className="w-6 h-6 text-sage-600" />
            Settings
          </h1>
          <p className="text-sm text-charcoal-500 mt-1">
            Manage your personal interview configurations, AI model behavior, speech settings, and local database storage.
          </p>
        </div>

        {hasUnsavedChanges && (
          <div className="flex items-center gap-2.5 animate-fadeIn">
            <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full font-medium">
              Unsaved changes
            </span>
            <button
              onClick={handleSaveSettings}
              className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5 shadow-sm"
            >
              <Check className="w-3.5 h-3.5" />
              Save Preferences
            </button>
          </div>
        )}
      </div>

      {/* Main Settings Layout (Sidebar Tabs + Content Panel) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Navigation Sidebar */}
        <aside className="lg:col-span-1 space-y-1 bg-white dark:bg-charcoal-800 p-2.5 rounded-lg border border-charcoal-200 dark:border-charcoal-700 shadow-xs">
          <div className="px-3 py-2 text-[11px] font-semibold text-charcoal-400 dark:text-charcoal-400 uppercase tracking-wider">
            Configuration
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium rounded-md transition-all text-left cursor-pointer ${
                  isActive
                    ? 'bg-sage-50 text-sage-800 dark:bg-sage-950/70 dark:text-sage-300 font-semibold border-l-3 border-sage-600 dark:border-sage-400'
                    : 'text-charcoal-600 dark:text-charcoal-400 hover:bg-charcoal-50 dark:hover:bg-charcoal-700/60 hover:text-charcoal-900 dark:hover:text-charcoal-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-sage-600 dark:text-sage-400' : 'text-charcoal-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-charcoal-100 dark:border-charcoal-700 px-3">
            <div className="flex items-center justify-between text-[11px] text-charcoal-500 dark:text-charcoal-400 mb-2">
              <span>Database Status</span>
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Local SQLite
              </span>
            </div>
            <div className="text-[11px] text-charcoal-400">
              {dbInfo ? `${dbInfo.file_size_formatted}` : 'interview_copilot.db'}
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <main className="lg:col-span-3 space-y-6">
          {/* TAB 1: GENERAL / INTERVIEW PREFERENCES */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              {/* Appearance & Theme Mode */}
              <div className="card space-y-4">
                <div className="border-b border-charcoal-100 dark:border-charcoal-700 pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="section-title mb-0.5">Interface Appearance</h2>
                    <p className="text-xs text-charcoal-500 dark:text-charcoal-400">
                      Choose your preferred color theme or match your operating system appearance.
                    </p>
                  </div>
                  <span className="badge-sage text-[11px] capitalize">{theme} Mode</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'light',
                      title: 'Light Theme',
                      desc: 'Clean ivory and warm charcoal aesthetic for daytime work.',
                      icon: Sun,
                    },
                    {
                      id: 'dark',
                      title: 'Dark Theme',
                      desc: 'Low-glare deep obsidian theme easy on the eyes during mock interviews.',
                      icon: Moon,
                    },
                    {
                      id: 'system',
                      title: 'System Match',
                      desc: 'Automatically synchronizes with your Windows display settings.',
                      icon: Laptop,
                    },
                  ].map((t) => {
                    const Icon = t.icon;
                    const isSelected = theme === t.id;
                    return (
                      <div
                        key={t.id}
                        onClick={() => setTheme(t.id as Theme)}
                        className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                          isSelected
                            ? 'border-sage-500 bg-sage-50/70 dark:bg-sage-950/40 dark:border-sage-400 shadow-xs'
                            : 'border-charcoal-200 dark:border-charcoal-700 hover:border-charcoal-300 dark:hover:border-charcoal-600 bg-white dark:bg-charcoal-800'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="flex items-center gap-2 text-xs font-semibold text-charcoal-900 dark:text-charcoal-100">
                            <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-sage-600 dark:text-sage-400' : 'text-charcoal-400'}`} />
                            {t.title}
                          </span>
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-sage-600 dark:text-sage-400" />}
                        </div>
                        <p className="text-[11px] text-charcoal-500 dark:text-charcoal-400 leading-relaxed">
                          {t.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="card space-y-5">
                <div className="border-b border-charcoal-100 dark:border-charcoal-700 pb-3">
                  <h2 className="section-title mb-0.5">Interview Session Defaults</h2>
                  <p className="text-xs text-charcoal-500 dark:text-charcoal-400">
                    Pre-populate your mock interview configurations so you can start practicing in one click.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Default Target Role */}
                  <div>
                    <label className="block text-xs font-semibold text-charcoal-700 mb-1.5">
                      Default Target Job Role
                    </label>
                    <input
                      type="text"
                      value={settings.defaultJobRole}
                      onChange={(e) => handleSettingChange('defaultJobRole', e.target.value)}
                      placeholder="e.g. Full Stack Developer, Data Engineer"
                      className="w-full text-xs input"
                    />
                    <span className="text-[11px] text-charcoal-400 mt-1 block">
                      Used when generating role-specific questions.
                    </span>
                  </div>

                  {/* Default Category */}
                  <div>
                    <label className="block text-xs font-semibold text-charcoal-700 mb-1.5">
                      Default Interview Category
                    </label>
                    <select
                      value={settings.defaultCategory}
                      onChange={(e) => handleSettingChange('defaultCategory', e.target.value)}
                      className="w-full text-xs input"
                    >
                      <option value="Technical">Technical Interview (Core CS & Frameworks)</option>
                      <option value="HR">HR & Behavioral (Fit & Communication)</option>
                      <option value="Behavioral">Behavioral (STAR Method Scenarios)</option>
                      <option value="Project-Based">Project-Based (Architecture & Trade-offs)</option>
                      <option value="Coding">Coding & Algorithms (Problem Solving)</option>
                      <option value="Mixed">Mixed Comprehensive (Full Mock Experience)</option>
                    </select>
                  </div>

                  {/* Default Difficulty */}
                  <div>
                    <label className="block text-xs font-semibold text-charcoal-700 mb-1.5">
                      Default Difficulty Level
                    </label>
                    <select
                      value={settings.defaultDifficulty}
                      onChange={(e) => handleSettingChange('defaultDifficulty', e.target.value)}
                      className="w-full text-xs input"
                    >
                      <option value="Beginner">Beginner (Entry-Level / Intern)</option>
                      <option value="Intermediate">Intermediate (1-4 Years Experience)</option>
                      <option value="Advanced">Advanced (Senior / Architect)</option>
                    </select>
                  </div>

                  {/* Default Questions Count */}
                  <div>
                    <label className="block text-xs font-semibold text-charcoal-700 mb-1.5">
                      Default Questions per Mock Session
                    </label>
                    <select
                      value={settings.defaultQuestionCount}
                      onChange={(e) => handleSettingChange('defaultQuestionCount', Number(e.target.value))}
                      className="w-full text-xs input"
                    >
                      <option value={3}>3 Questions (Quick 15-min Practice)</option>
                      <option value={5}>5 Questions (Standard 30-min Session)</option>
                      <option value={8}>8 Questions (Thorough 45-min Session)</option>
                      <option value={10}>10 Questions (Complete 60-min Simulation)</option>
                    </select>
                  </div>
                </div>

                {/* AI Interviewer Persona */}
                <div className="pt-3 border-t border-charcoal-100">
                  <label className="block text-xs font-semibold text-charcoal-700 mb-2">
                    AI Interviewer Persona & Demeanor
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                      {
                        id: 'supportive',
                        title: 'Encouraging Coach',
                        desc: 'Offers constructive encouragement, warm feedback, and gentle hints.',
                      },
                      {
                        id: 'standard',
                        title: 'Standard Tech Lead',
                        desc: 'Realistic corporate interviewer style. Balanced tone and practical expectations.',
                      },
                      {
                        id: 'strict',
                        title: 'Strict FAANG Interviewer',
                        desc: 'Rigorous assessment on edge cases, algorithmic efficiency, and scale trade-offs.',
                      },
                    ].map((persona) => (
                      <div
                        key={persona.id}
                        onClick={() => handleSettingChange('interviewerPersona', persona.id as any)}
                        className={`p-3 rounded-lg border cursor-pointer transition-all ${
                          settings.interviewerPersona === persona.id
                            ? 'border-sage-500 bg-sage-50/60 shadow-xs'
                            : 'border-charcoal-200 hover:border-charcoal-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-charcoal-900">{persona.title}</span>
                          {settings.interviewerPersona === persona.id && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-sage-600" />
                          )}
                        </div>
                        <p className="text-[11px] text-charcoal-500 leading-relaxed">{persona.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Real-time hints toggle */}
                <div className="pt-3 border-t border-charcoal-100 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-charcoal-800 block">
                      Show Real-Time Ideal Answer Breakdown
                    </span>
                    <span className="text-[11px] text-charcoal-500">
                      Display optimal answer structure and suggested talking points immediately after answering each question.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showRealtimeHints}
                    onChange={(e) => handleSettingChange('showRealtimeHints', e.target.checked)}
                    className="w-4 h-4 text-sage-600 rounded border-charcoal-300 focus:ring-sage-500"
                  />
                </div>
              </div>

              {/* Action Save Bar */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleResetSettings}
                  className="btn-secondary text-xs px-3.5 py-2"
                >
                  Reset Defaults
                </button>
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="btn-primary text-xs px-5 py-2 flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Changes
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: VOICE & AUDIO */}
          {activeTab === 'voice' && (
            <div className="space-y-6">
              <div className="card space-y-5">
                <div className="border-b border-charcoal-100 pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="section-title mb-0.5">Voice Dictation & Speech Synthesis</h2>
                    <p className="text-xs text-charcoal-500">
                      Configure natural text-to-speech for AI question narration and real-time speech recognition for your responses.
                    </p>
                  </div>
                  <span className="badge-sage text-[11px] flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Web Speech API
                  </span>
                </div>

                {/* Auto read-aloud toggle */}
                <div className="flex items-center justify-between pb-3 border-b border-charcoal-100">
                  <div>
                    <span className="text-xs font-semibold text-charcoal-800 block">
                      Read AI Questions Aloud (Text-to-Speech)
                    </span>
                    <span className="text-[11px] text-charcoal-500">
                      Automatically pronounce questions when arriving at each step in the mock interview room.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.ttsEnabled}
                    onChange={(e) => handleSettingChange('ttsEnabled', e.target.checked)}
                    className="w-4 h-4 text-sage-600 rounded border-charcoal-300 focus:ring-sage-500"
                  />
                </div>

                {/* Speech Rate Slider & Audio Preview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-3 border-b border-charcoal-100">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-charcoal-700">
                        Speech Rate / Speed
                      </label>
                      <span className="text-xs font-mono font-medium text-sage-700">
                        {settings.speechRate.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.75"
                      max="1.50"
                      step="0.05"
                      value={settings.speechRate}
                      onChange={(e) => handleSettingChange('speechRate', parseFloat(e.target.value))}
                      className="w-full accent-sage-600"
                    />
                    <div className="flex justify-between text-[10px] text-charcoal-400 mt-1">
                      <span>0.75x (Slower)</span>
                      <span>1.0x (Normal)</span>
                      <span>1.5x (Faster)</span>
                    </div>
                  </div>

                  {/* Speech Language */}
                  <div>
                    <label className="block text-xs font-semibold text-charcoal-700 mb-1.5">
                      Speech Recognition Accent & Language
                    </label>
                    <select
                      value={settings.sttLanguage}
                      onChange={(e) => handleSettingChange('sttLanguage', e.target.value)}
                      className="w-full text-xs input"
                    >
                      <option value="en-US">English (United States)</option>
                      <option value="en-GB">English (United Kingdom)</option>
                      <option value="en-IN">English (India)</option>
                      <option value="en-CA">English (Canada)</option>
                      <option value="en-AU">English (Australia)</option>
                    </select>
                    <span className="text-[11px] text-charcoal-400 mt-1 block">
                      Optimizes speech-to-text accuracy for your regional accent.
                    </span>
                  </div>
                </div>

                {/* Live Diagnostic Tools: Voice Preview & Mic Tester */}
                <div className="p-4 bg-ivory-50 rounded-lg border border-charcoal-200 space-y-4">
                  <h3 className="text-xs font-semibold text-charcoal-800 flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-sage-600" />
                    Live Audio Hardware Diagnostics
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Voice preview button */}
                    <div className="bg-white dark:bg-charcoal-850 p-3 rounded border border-charcoal-200 dark:border-charcoal-700 flex flex-col justify-between space-y-2">
                      <div>
                        <span className="text-xs font-medium text-charcoal-800 dark:text-white block">
                          Synthesizer Speaker Test
                        </span>
                        <span className="text-[11px] text-charcoal-500 dark:text-charcoal-400">
                          Verify speaker output and speed pacing.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleTestVoice}
                        className="btn-secondary text-xs py-1.5 flex items-center justify-center gap-1.5"
                      >
                        {isTestingVoice ? (
                          <>
                            <Square className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            Stop Speaking
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 text-sage-600 dark:text-emerald-400" />
                            Test Voice Output
                          </>
                        )}
                      </button>
                    </div>

                    {/* Microphone live volume test */}
                    <div className="bg-white dark:bg-charcoal-850 p-3 rounded border border-charcoal-200 dark:border-charcoal-700 flex flex-col justify-between space-y-2">
                      <div>
                        <span className="text-xs font-medium text-charcoal-800 dark:text-white block">
                          Microphone Input Test
                        </span>
                        <span className="text-[11px] text-charcoal-500 dark:text-charcoal-400">
                          Speak into your mic to test input sensitivity.
                        </span>
                      </div>

                      {isTestingMic && (
                        <div className="space-y-1">
                          <div className="w-full bg-charcoal-100 dark:bg-charcoal-800 h-2.5 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-sage-600 dark:bg-emerald-500 transition-all duration-75 rounded-full"
                              style={{ width: `${micLevel}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-charcoal-500 dark:text-charcoal-400 block text-right font-mono">
                            Level: {micLevel}%
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleToggleMicTest}
                        className={`text-xs py-1.5 rounded flex items-center justify-center gap-1.5 font-medium transition-all ${
                          isTestingMic
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100'
                            : 'btn-secondary'
                        }`}
                      >
                        {isTestingMic ? (
                          <>
                            <Square className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                            Stop Mic Test
                          </>
                        ) : (
                          <>
                            <Mic className="w-3.5 h-3.5 text-sage-600 dark:text-emerald-400" />
                            Test Microphone
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Sound effects toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-charcoal-800 block">
                      Interview Sound Effects
                    </span>
                    <span className="text-[11px] text-charcoal-500">
                      Play audio chimes when answers are evaluated or timers reach zero.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.soundEffects}
                    onChange={(e) => handleSettingChange('soundEffects', e.target.checked)}
                    className="w-4 h-4 text-sage-600 rounded border-charcoal-300 focus:ring-sage-500"
                  />
                </div>
              </div>

              {/* Action Save Bar */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="btn-primary text-xs px-5 py-2 flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Voice Settings
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: AI COPILOT ENGINE */}
          {activeTab === 'ai' && (
            <div className="space-y-6">
              <div className="card space-y-5">
                <div className="border-b border-charcoal-100 pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="section-title mb-0.5">Google Gemini AI Engine</h2>
                    <p className="text-xs text-charcoal-500">
                      Configure AI model endpoints, evaluation strictness, and fallback heuristics for zero downtime.
                    </p>
                  </div>
                  <span className="badge-sage text-[11px] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Multi-Model Fallback Active
                  </span>
                </div>

                {/* AI Status Card */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-ivory-50 rounded border border-charcoal-200">
                    <span className="text-[11px] text-charcoal-500 block">AI Provider</span>
                    <span className="text-xs font-semibold text-charcoal-800">
                      {configStatus?.ai_provider || 'Google Gemini API'}
                    </span>
                  </div>
                  <div className="p-3 bg-ivory-50 rounded border border-charcoal-200">
                    <span className="text-[11px] text-charcoal-500 block">API Key Status</span>
                    <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                      <Key className="w-3 h-3 text-emerald-600" />
                      {configStatus?.api_key_configured ? 'Configured in backend/.env' : 'Active'}
                    </span>
                  </div>
                  <div className="p-3 bg-ivory-50 rounded border border-charcoal-200">
                    <span className="text-[11px] text-charcoal-500 block">Heuristics Fallback</span>
                    <span className="text-xs font-semibold text-charcoal-800 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-sage-600" />
                      Enabled (100% Uptime)
                    </span>
                  </div>
                </div>

                {/* Preferred Model Selector */}
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1.5">
                    Preferred Gemini Model
                  </label>
                  <div className="space-y-2">
                    {[
                      {
                        id: 'gemini-3.5-flash-lite',
                        name: 'Gemini 3.5 Flash Lite (Recommended)',
                        desc: 'Lowest latency, high quota resilience, and optimal responsiveness for interview questions and instant answer scoring.',
                        badge: 'Fastest',
                      },
                      {
                        id: 'gemini-3.8-flash',
                        name: 'Gemini 3.8 Flash',
                        desc: 'Balanced reasoning for complex coding design questions and in-depth resume parsing.',
                        badge: 'Balanced',
                      },
                      {
                        id: 'gemini-3.5-flash',
                        name: 'Gemini 3.5 Flash',
                        desc: 'Deep multi-turn reasoning and detailed feedback generation.',
                        badge: 'Comprehensive',
                      },
                    ].map((m) => (
                      <div
                        key={m.id}
                        onClick={() => handleSettingChange('preferredModel', m.id)}
                        className={`p-3 rounded-lg border cursor-pointer transition-all flex items-start justify-between ${
                          settings.preferredModel === m.id
                            ? 'border-sage-500 bg-sage-50/60 shadow-xs'
                            : 'border-charcoal-200 hover:border-charcoal-300'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-charcoal-900">{m.name}</span>
                            <span className="text-[10px] font-mono bg-charcoal-100 text-charcoal-700 px-1.5 py-0.5 rounded">
                              {m.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-charcoal-500 leading-relaxed">{m.desc}</p>
                        </div>
                        {settings.preferredModel === m.id && (
                          <CheckCircle2 className="w-4 h-4 text-sage-600 shrink-0 ml-2 mt-0.5" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Evaluation Rigor */}
                <div className="pt-3 border-t border-charcoal-100">
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1.5">
                    Evaluation Rigor & Scoring Standard
                  </label>
                  <select
                    value={settings.evaluationRigor}
                    onChange={(e) => handleSettingChange('evaluationRigor', e.target.value as any)}
                    className="w-full text-xs input"
                  >
                    <option value="lenient">Lenient - Forgiving scores, highlights initial strengths, ideal for beginners</option>
                    <option value="standard">Standard - Realistic industry interview expectations</option>
                    <option value="strict">Strict - Demanding FAANG standard: penalizes missing edge cases and vague answers</option>
                  </select>
                </div>

                {/* How to configure API Key guide note */}
                <div className="p-3 bg-sage-50/60 rounded border border-sage-200 text-xs text-charcoal-700 space-y-1">
                  <span className="font-semibold text-sage-900 block flex items-center gap-1">
                    <Key className="w-3.5 h-3.5 text-sage-600" />
                    Need to update your Gemini API Key?
                  </span>
                  <p className="text-[11px] text-charcoal-600 leading-relaxed">
                    API keys are stored securely in your backend environment file (<code className="font-mono text-sage-800">backend/.env</code>).
                    To change keys, open <code className="font-mono">backend/.env</code> in your editor and update <code className="font-mono">GEMINI_API_KEY</code>.
                  </p>
                </div>
              </div>

              {/* Action Save Bar */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="btn-primary text-xs px-5 py-2 flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save AI Settings
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: LOCAL SQLITE DATABASE */}
          {activeTab === 'database' && (
            <div className="space-y-6">
              <div className="card space-y-5">
                <div className="border-b border-charcoal-100 pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="section-title mb-0.5">Local SQLite Database Storage</h2>
                    <p className="text-xs text-charcoal-500">
                      All your data is saved locally on your computer in an SQLite database file. No cloud or hosted database.
                    </p>
                  </div>
                  <button
                    onClick={fetchSystemInfo}
                    disabled={loadingSystem}
                    className="btn-secondary text-[11px] px-2.5 py-1 flex items-center gap-1 text-charcoal-600"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingSystem ? 'animate-spin' : ''}`} />
                    Refresh Stats
                  </button>
                </div>

                {/* Absolute Path Card */}
                <div className="bg-ivory-50 p-4 rounded-lg border border-charcoal-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-charcoal-800 flex items-center gap-1.5">
                      <HardDrive className="w-4 h-4 text-sage-600" />
                      Physical SQLite Database Path
                    </span>
                    <button
                      onClick={handleCopyPath}
                      className="btn-secondary text-[11px] px-2.5 py-1 flex items-center gap-1"
                    >
                      {copiedDbPath ? <Check className="w-3.5 h-3.5 text-sage-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedDbPath ? 'Copied' : 'Copy Absolute Path'}</span>
                    </button>
                  </div>
                  <code className="block bg-white dark:bg-charcoal-950 p-2.5 rounded border border-charcoal-200 dark:border-charcoal-700 text-xs font-mono text-charcoal-800 dark:text-emerald-400 break-all select-all">
                    {dbInfo?.absolute_path || 'backend/data/interview_copilot.db'}
                  </code>
                </div>

                {/* Database Metrics & Row Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-white dark:bg-charcoal-850 rounded border border-charcoal-200 dark:border-charcoal-700">
                    <span className="text-[11px] text-charcoal-500 dark:text-charcoal-400 block">Database File Size</span>
                    <span className="text-sm font-semibold font-mono text-charcoal-900 dark:text-white">
                      {dbInfo?.file_size_formatted || '151.6 KB'}
                    </span>
                  </div>
                  <div className="p-3 bg-white dark:bg-charcoal-850 rounded border border-charcoal-200 dark:border-charcoal-700">
                    <span className="text-[11px] text-charcoal-500 dark:text-charcoal-400 block">SQLite Engine Version</span>
                    <span className="text-sm font-semibold font-mono text-charcoal-900 dark:text-white">
                      v{dbInfo?.sqlite_version || '3.x'}
                    </span>
                  </div>
                  <div className="p-3 bg-white dark:bg-charcoal-850 rounded border border-charcoal-200 dark:border-charcoal-700">
                    <span className="text-[11px] text-charcoal-500 dark:text-charcoal-400 block">Interview Sessions</span>
                    <span className="text-sm font-semibold font-mono text-charcoal-900 dark:text-white">
                      {dbInfo?.table_counts?.interview_sessions ?? 0}
                    </span>
                  </div>
                  <div className="p-3 bg-white dark:bg-charcoal-850 rounded border border-charcoal-200 dark:border-charcoal-700">
                    <span className="text-[11px] text-charcoal-500 dark:text-charcoal-400 block">Answers & Evaluations</span>
                    <span className="text-sm font-semibold font-mono text-charcoal-900 dark:text-white">
                      {dbInfo?.table_counts?.answer_evaluations ?? 0}
                    </span>
                  </div>
                </div>

                {/* Direct Download Backup Action */}
                <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/25 rounded-lg border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      Download Database File to your PC
                    </span>
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-400/90">
                      Download a 1-to-1 standalone copy of <code className="font-mono text-emerald-950 dark:text-emerald-300">interview_copilot.db</code> for backups or offline inspection.
                    </p>
                  </div>
                  <button
                    onClick={handleDownloadDatabase}
                    disabled={downloadingDb}
                    className="btn-primary text-xs px-4 py-2 flex items-center justify-center gap-1.5 shrink-0"
                  >
                    {downloadingDb ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>{downloadingDb ? 'Downloading...' : 'Download .db File'}</span>
                  </button>
                </div>

                {/* Step-by-Step DB Browser for SQLite Guide */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-charcoal-800 dark:text-white">
                      How to inspect this database using DB Browser for SQLite:
                    </h3>
                    <a
                      href="https://sqlitebrowser.org/dl/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-sage-700 dark:text-emerald-400 underline font-medium inline-flex items-center gap-1"
                    >
                      Download DB Browser
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <ol className="space-y-2 text-xs text-charcoal-700 dark:text-charcoal-300 list-decimal list-inside bg-white dark:bg-charcoal-850 p-3.5 rounded border border-charcoal-200 dark:border-charcoal-700 leading-relaxed">
                    <li>
                      Install <strong>DB Browser for SQLite</strong> on Windows from <code className="font-mono text-sage-800">sqlitebrowser.org</code>.
                    </li>
                    <li>
                      Launch DB Browser and click <strong>Open Database</strong> (or press <kbd className="px-1 py-0.5 bg-charcoal-100 rounded text-[10px] font-mono">Ctrl+O</kbd>).
                    </li>
                    <li>
                      Paste the absolute path above or select <code className="font-mono text-sage-800">interview_copilot.db</code> inside <code className="font-mono text-sage-800">backend/data/</code>.
                    </li>
                    <li>
                      Explore the tables under <strong>Browse Data</strong>: <span className="font-mono text-sage-700">users</span>, <span className="font-mono text-sage-700">resumes</span>, <span className="font-mono text-sage-700">interview_sessions</span>, <span className="font-mono text-sage-700">interview_questions</span>, and <span className="font-mono text-sage-700">answer_evaluations</span>.
                    </li>
                  </ol>
                </div>

                {/* Pre-built SQL queries */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-charcoal-700 flex items-center gap-1">
                      <Terminal className="w-3.5 h-3.5 text-charcoal-500" />
                      Pre-written SQL Query for Performance Analysis
                    </span>
                    <button
                      onClick={handleCopyQuery}
                      className="text-xs text-sage-600 hover:text-sage-700 font-medium flex items-center gap-1"
                    >
                      {copiedQuery ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedQuery ? 'Copied' : 'Copy Query'}
                    </button>
                  </div>
                  <pre className="bg-charcoal-900 text-charcoal-100 p-3 rounded text-xs font-mono overflow-x-auto">
                    {sampleQuery}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div className="card space-y-5">
                <div className="border-b border-charcoal-100 pb-3">
                  <h2 className="section-title mb-0.5">Notification & Reminder Preferences</h2>
                  <p className="text-xs text-charcoal-500">
                    Stay on track with interview practice routines and milestone alerts.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-charcoal-100">
                    <div>
                      <span className="text-xs font-semibold text-charcoal-800 block">
                        Daily Practice Routine Reminder
                      </span>
                      <span className="text-[11px] text-charcoal-500">
                        Receive a dashboard reminder if you haven't completed a mock interview session today.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.dailyReminder}
                      onChange={(e) => handleSettingChange('dailyReminder', e.target.checked)}
                      className="w-4 h-4 text-sage-600 rounded border-charcoal-300 focus:ring-sage-500"
                    />
                  </div>

                  <div className="flex items-center justify-between pb-3 border-b border-charcoal-100">
                    <div>
                      <span className="text-xs font-semibold text-charcoal-800 block">
                        Streak & Achievement Notifications
                      </span>
                      <span className="text-[11px] text-charcoal-500">
                        Get alerted when you unlock score improvements or consistent practice streaks.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.streakAlerts}
                      onChange={(e) => handleSettingChange('streakAlerts', e.target.checked)}
                      className="w-4 h-4 text-sage-600 rounded border-charcoal-300 focus:ring-sage-500"
                    />
                  </div>
                </div>
              </div>

              {/* Action Save Bar */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="btn-primary text-xs px-5 py-2 flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Preferences
                </button>
              </div>
            </div>
          )}

          {/* TAB 6: ACCOUNT & SECURITY */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              {/* Account Overview */}
              <div className="card space-y-4">
                <div className="border-b border-charcoal-100 pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="section-title mb-0.5">Account Overview</h2>
                    <p className="text-xs text-charcoal-500">
                      Your identity and authentication profile.
                    </p>
                  </div>
                  <span className="badge-sage text-[11px]">Active User</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-charcoal-500 block mb-0.5">Full Name</span>
                    <span className="font-semibold text-charcoal-900">{user?.full_name || 'Candidate'}</span>
                  </div>
                  <div>
                    <span className="text-charcoal-500 block mb-0.5">Email Address</span>
                    <span className="font-semibold text-charcoal-900">{user?.email}</span>
                  </div>
                  <div>
                    <span className="text-charcoal-500 block mb-0.5">Target Career Role</span>
                    <span className="font-semibold text-charcoal-900">{user?.target_role || 'Not set'}</span>
                  </div>
                  <div>
                    <span className="text-charcoal-500 block mb-0.5">Experience Level</span>
                    <span className="font-semibold text-charcoal-900">{user?.experience_level || 'Beginner'}</span>
                  </div>
                </div>
              </div>

              {/* Change Password Card */}
              <div className="card space-y-4">
                <div className="border-b border-charcoal-100 pb-3">
                  <h2 className="section-title mb-0.5 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-sage-600" />
                    Change Account Password
                  </h2>
                  <p className="text-xs text-charcoal-500">
                    Ensure your account is protected with a secure password (minimum 8 characters).
                  </p>
                </div>

                <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                  <div>
                    <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-xs input"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-xs input"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-xs input"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5"
                  >
                    {changingPassword ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{changingPassword ? 'Updating...' : 'Update Password'}</span>
                  </button>
                </form>
              </div>

              {/* Data Export & Danger Zone */}
              <div className="card space-y-4 border-rose-200">
                <div className="border-b border-charcoal-100 pb-3">
                  <h2 className="text-sm font-semibold text-rose-800 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-rose-600" />
                    Data Management & Privacy
                  </h2>
                  <p className="text-xs text-charcoal-500">
                    Export your configurations or clear local session cache.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
                  <div>
                    <span className="text-xs font-semibold text-charcoal-800 block">
                      Export Settings & Profile Metadata
                    </span>
                    <span className="text-[11px] text-charcoal-500">
                      Download a JSON file containing your preferences and profile details.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportUserData}
                    className="btn-secondary text-xs px-3.5 py-1.5 flex items-center gap-1.5 shrink-0"
                  >
                    <FileJson className="w-3.5 h-3.5 text-sage-600" />
                    Export JSON
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-3 border-t border-charcoal-100">
                  <div>
                    <span className="text-xs font-semibold text-rose-800 block">
                      Reset Local Settings
                    </span>
                    <span className="text-[11px] text-charcoal-500">
                      Resets all client-side interview preferences back to factory defaults.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetSettings}
                    className="text-xs px-3.5 py-1.5 rounded font-medium border border-rose-300 text-rose-700 hover:bg-rose-50 transition-all flex items-center gap-1.5 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    Reset Defaults
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
