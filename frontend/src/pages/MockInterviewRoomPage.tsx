import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { interviewService } from '../services/interview.service';
import { useSpeechRecognition, speakText, stopSpeaking } from '../hooks/useSpeech';
import { getStoredSettings } from '../utils/settings';
import type { InterviewSession, InterviewQuestion, AnswerEvaluation } from '../types';
import { getErrorMessage, getScoreBg, getDifficultyColor } from '../utils';
import toast from 'react-hot-toast';
import {
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Clock,
  ArrowRight,
  Sparkles,
  BookOpen,
  ChevronDown,
  ChevronUp,
  XCircle,
  Code2,
  Play,
  Terminal,
  RotateCcw,
  Check,
  Copy,
} from 'lucide-react';

export function MockInterviewRoomPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const sessionId = Number(id);

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<InterviewQuestion | null>(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(1);
  const [answerText, setAnswerText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);

  // Evaluation state for the most recently submitted answer
  const [lastEvaluation, setLastEvaluation] = useState<AnswerEvaluation | null>(null);
  const [showIdealAnswer, setShowIdealAnswer] = useState(false);

  // Response mode: 'text' (written / spoken) vs 'code' (integrated code editor & compiler)
  const [responseMode, setResponseMode] = useState<'text' | 'code'>('text');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('python');
  const [codeContent, setCodeContent] = useState<string>('');
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [compilerOutput, setCompilerOutput] = useState<{
    stdout: string;
    stderr: string;
    success: boolean;
    execution_time_ms: number;
  } | null>(null);
  const [compilerTab, setCompilerTab] = useState<'terminal' | 'input'>('terminal');
  const [customInput, setCustomInput] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Audio / Speech state
  const [ttsEnabled, setTtsEnabled] = useState(getStoredSettings().ttsEnabled);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const {
    isListening,
    transcript,
    interimTranscript,
    setTranscript,
    startListening,
    stopListening,
    resetTranscript,
    isSupported: isSpeechSupported,
    error: speechError,
    browserNotice,
  } = useSpeechRecognition();

  // Timer
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());

  // Keep answerText updated with speech transcript in real-time
  useEffect(() => {
    if (transcript) {
      setAnswerText(transcript);
    }
  }, [transcript]);

  // Synchronize when switching questions or starting dictation
  const handleStartListening = () => {
    // Prime the transcript with whatever text is already in the answer textarea
    if (answerText.trim() && !transcript) {
      setTranscript(answerText.trim());
    }
    startListening();
  };

  useEffect(() => {
    if (speechError) {
      toast.error(speechError, { duration: 5000 });
    }
  }, [speechError]);

  // Overall session timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch initial session state & load next question
  useEffect(() => {
    if (!sessionId) return;

    interviewService.getInterview(sessionId)
      .then((sess) => {
        setSession(sess);
        setTotalQuestions(sess.total_questions);
        if (sess.status === 'completed') {
          navigate(`/interview/results/${sessionId}`);
          return;
        }
        loadNextQuestion();
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setLoading(false);
      });

    return () => {
      stopSpeaking();
      stopListening();
    };
  }, [sessionId]);

  const getBoilerplateForSkill = (skill?: string, lang?: string) => {
    const s = (skill || '').toLowerCase();
    const l = (lang || selectedLanguage).toLowerCase();

    if (l === 'python' || s.includes('python') || s.includes('fastapi') || s.includes('django') || s.includes('flask')) {
      return `# Solution in Python
def solution():
    # Write your implementation here
    result = "Hello, Interview Copilot!"
    return result

if __name__ == "__main__":
    print(solution())
`;
    }
    if (l === 'javascript' || l === 'js' || s.includes('react') || s.includes('node') || s.includes('vue') || s.includes('express')) {
      return `// Solution in JavaScript (Node.js)
function solution() {
    // Write your implementation here
    return { status: "success", message: "Hello, Interview Copilot!" };
}

console.log(solution());
`;
    }
    if (l === 'sql' || s.includes('sql') || s.includes('postgres') || s.includes('mysql') || s.includes('database')) {
      return `-- SQLite / SQL Solution
CREATE TABLE IF NOT EXISTS demo (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    score REAL
);

INSERT INTO demo (name, score) VALUES ('Alice', 95.5), ('Bob', 88.0);

SELECT * FROM demo WHERE score > 90;
`;
    }
    return `# Solution
def solution():
    return "Complete your solution here"

print(solution())
`;
  };

  const handleRunCode = async () => {
    if (!codeContent.trim()) {
      toast.error('Please write some code first before running.');
      return;
    }
    setIsRunningCode(true);
    setCompilerTab('terminal');
    try {
      const res = await interviewService.runCode(
        selectedLanguage,
        codeContent,
        customInput
      );
      setCompilerOutput(res);
      if (res.success) {
        toast.success(`Executed in ${res.execution_time_ms}ms`);
      } else {
        toast.error('Execution encountered errors or non-zero exit.');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      setCompilerOutput({
        stdout: '',
        stderr: getErrorMessage(err),
        success: false,
        execution_time_ms: 0,
      });
    } finally {
      setIsRunningCode(false);
    }
  };

  const copyCodeToClipboard = () => {
    navigator.clipboard.writeText(codeContent);
    setCopiedCode(true);
    toast.success('Code copied to clipboard!');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const loadNextQuestion = async () => {
    setLoading(true);
    setLastEvaluation(null);
    setShowIdealAnswer(false);
    setAnswerText('');
    setCompilerOutput(null);
    setQuestionStartTime(Date.now());

    try {
      const data = await interviewService.getNextQuestion(sessionId);
      setAnsweredCount(data.questions_answered);
      setTotalQuestions(data.total_questions);

      if (data.interview_complete || !data.question) {
        // Complete the interview automatically
        handleCompleteInterview();
        return;
      }

      setCurrentQuestion(data.question);

      // Detect if question is a coding question
      const isCoding =
        data.question.question_type === 'coding' ||
        data.question.question_text.toLowerCase().includes('write a') ||
        data.question.question_text.toLowerCase().includes('implement') ||
        data.question.question_text.toLowerCase().includes('[coding challenge]');

      if (isCoding) {
        setResponseMode('code');
        // Auto select language from session target_skill
        const skill = session?.target_skill?.toLowerCase() || '';
        let initialLang = 'python';
        if (skill.includes('react') || skill.includes('javascript') || skill.includes('node') || skill.includes('express')) {
          initialLang = 'javascript';
        } else if (skill.includes('sql') || skill.includes('postgres') || skill.includes('database')) {
          initialLang = 'sql';
        }
        setSelectedLanguage(initialLang);
        setCodeContent(getBoilerplateForSkill(session?.target_skill, initialLang));
      } else {
        setResponseMode('text');
      }

      // Auto-read question if TTS enabled
      if (ttsEnabled) {
        handleSpeak(data.question.question_text);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = (text: string) => {
    setIsSpeaking(true);
    speakText(text, () => setIsSpeaking(false));
  };

  const toggleSpeechOutput = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      setTtsEnabled(false);
    } else {
      setTtsEnabled(true);
      if (currentQuestion) {
        handleSpeak(currentQuestion.question_text);
      }
    }
  };

  const toggleMic = () => {
    if (isListening) {
      stopListening();
      toast('Voice input paused.', { icon: '⏹️' });
    } else {
      if (!isSpeechSupported) {
        toast.error('Voice input is not supported in this browser. Please use Chrome or Edge.');
        return;
      }
      handleStartListening();
      toast('Listening... Speak into your microphone now.', { icon: '🎙️' });
    }
  };

  const handleSubmitAnswer = async () => {
    // Choose either code or text answer based on responseMode
    const effectiveAnswer = responseMode === 'code' ? codeContent.trim() : answerText.trim();

    if (!currentQuestion || !effectiveAnswer) {
      toast.error(
        responseMode === 'code'
          ? 'Please write some code in the editor before submitting.'
          : 'Please enter or dictate an answer before submitting.'
      );
      return;
    }

    if (isListening) {
      stopListening();
    }
    stopSpeaking();

    setSubmitting(true);
    const timeTaken = Math.round((Date.now() - questionStartTime) / 1000);

    // If submitting code, format it nicely with language prefix for AI evaluation
    const finalAnswer =
      responseMode === 'code'
        ? `\`\`\`${selectedLanguage}\n${effectiveAnswer}\n\`\`\`\n\nCompiler Output:\n${compilerOutput ? compilerOutput.stdout || compilerOutput.stderr : 'Code submitted for review'}`
        : effectiveAnswer;

    try {
      const result = await interviewService.submitAnswer(
        sessionId,
        currentQuestion.id,
        finalAnswer,
        undefined,
        timeTaken
      );

      setLastEvaluation(result.evaluation);
      setAnsweredCount((prev) => prev + 1);
      toast.success('Answer evaluated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteInterview = async () => {
    setCompleting(true);
    stopSpeaking();
    stopListening();
    try {
      await interviewService.completeInterview(sessionId);
      toast.success('Interview completed!');
      navigate(`/interview/results/${sessionId}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCompleting(false);
    }
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading && !currentQuestion) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 text-sage-600 animate-spin" />
        <p className="text-sm text-charcoal-600 font-medium">Preparing question from Gemini AI...</p>
      </div>
    );
  }

  const progressPercentage = Math.round(((answeredCount) / (totalQuestions || 1)) * 100);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Top Session Status Bar */}
      <div className="card py-3 px-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-charcoal-800 dark:text-white text-sm">
            {session?.target_skill ? `${session.target_skill} Practice` : (session?.job_role || 'Mock Interview')}
          </span>
          <span className={`badge ${getDifficultyColor(session?.difficulty || 'Intermediate')}`}>
            {session?.difficulty}
          </span>
          {session?.target_skill ? (
            <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border dark:border-emerald-500/40 font-semibold flex items-center gap-1">
              <span>🎯 Dedicated Skill Practice</span>
            </span>
          ) : (
            <span className="badge badge-sage">
              {session?.category}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-charcoal-500">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-charcoal-400" />
            <span>{formatTimer(secondsElapsed)}</span>
          </div>

          <div className="flex items-center gap-2">
            <span>Question {Math.min(answeredCount + 1, totalQuestions)} of {totalQuestions}</span>
            <div className="w-24 bg-charcoal-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-sage-600 h-full transition-all duration-300"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>

          <button
            onClick={handleCompleteInterview}
            disabled={completing}
            className="text-rose-600 hover:text-rose-700 flex items-center gap-1 text-xs font-semibold pl-2 border-l border-charcoal-200"
          >
            <XCircle className="w-3.5 h-3.5" />
            End Session
          </button>
        </div>
      </div>

      {/* Main Question Card */}
      {currentQuestion && (
        <div className="card border-sage-200 dark:border-sage-800/80 bg-white dark:bg-charcoal-800 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-sage-100 dark:bg-sage-950 text-sage-700 dark:text-sage-300 font-bold text-xs flex items-center justify-center">
                Q{currentQuestion.order_index + 1}
              </span>
              <span className="text-xs font-medium uppercase tracking-wider text-charcoal-400 dark:text-charcoal-400">
                {currentQuestion.question_type || 'Interview Question'}
              </span>
              {currentQuestion.is_follow_up && (
                <span className="badge badge-amber text-[10px]">Follow-Up</span>
              )}
            </div>

            <button
              onClick={toggleSpeechOutput}
              className={`p-2 rounded text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                isSpeaking
                  ? 'bg-sage-100 dark:bg-sage-950 text-sage-700 dark:text-sage-300 font-medium'
                  : 'text-charcoal-400 hover:text-charcoal-600 dark:hover:text-charcoal-200 hover:bg-ivory-200 dark:hover:bg-charcoal-700/60'
              }`}
              title={isSpeaking ? 'Mute Question Voice' : 'Read Question Aloud'}
            >
              {isSpeaking ? (
                <>
                  <Volume2 className="w-4 h-4 text-sage-600 dark:text-sage-400 animate-pulse" />
                  <span>Speaking...</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4" />
                  <span>Read Aloud</span>
                </>
              )}
            </button>
          </div>

          <h2 className="text-lg font-medium text-charcoal-800 dark:text-white leading-relaxed">
            {currentQuestion.question_text}
          </h2>
        </div>
      )}

      {/* Answer, Voice & Integrated Code Compiler Card (Visible when NOT yet evaluated for this turn) */}
      {!lastEvaluation && (
        <div className="card space-y-4">
          {/* Response Mode Selector Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal-100 dark:border-charcoal-700/80 pb-3">
            <div className="flex items-center gap-1.5 p-1 bg-charcoal-100/70 dark:bg-charcoal-900/80 rounded-lg">
              <button
                type="button"
                onClick={() => setResponseMode('text')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  responseMode === 'text'
                    ? 'bg-white dark:bg-charcoal-700 text-charcoal-900 dark:text-white shadow-sm'
                    : 'text-charcoal-500 dark:text-slate-400 hover:text-charcoal-800 dark:hover:text-white'
                }`}
              >
                <span>Written / Voice Response</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setResponseMode('code');
                  if (!codeContent) {
                    setCodeContent(getBoilerplateForSkill(session?.target_skill, selectedLanguage));
                  }
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  responseMode === 'code'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-charcoal-500 dark:text-slate-400 hover:text-charcoal-800 dark:hover:text-white'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Code Editor & Compiler</span>
              </button>
            </div>

            {/* Right side controls per mode */}
            {responseMode === 'text' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`btn-secondary text-xs px-3.5 py-1.5 flex items-center gap-1.5 font-medium transition-all ${
                    isListening
                      ? 'border-rose-500 text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-400 animate-pulse ring-2 ring-rose-400/40'
                      : ''
                  }`}
                >
                  {isListening ? (
                    <>
                      <Mic className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                      <span>Listening... (Click to Finish)</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Voice Input (Dictate)</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  value={selectedLanguage}
                  onChange={(e) => {
                    const nextLang = e.target.value;
                    setSelectedLanguage(nextLang);
                    setCodeContent(getBoilerplateForSkill(session?.target_skill, nextLang));
                  }}
                  className="bg-white dark:bg-charcoal-900 border border-charcoal-200 dark:border-charcoal-700 text-xs rounded-lg px-2.5 py-1.5 font-mono text-charcoal-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="python">Python 3</option>
                  <option value="javascript">JavaScript (Node.js)</option>
                  <option value="sql">SQL (SQLite DB)</option>
                </select>

                <button
                  type="button"
                  onClick={copyCodeToClipboard}
                  className="btn-secondary text-xs px-2.5 py-1.5 flex items-center gap-1"
                  title="Copy code"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRunCode}
                  disabled={isRunningCode || !codeContent.trim()}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {isRunningCode ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Running...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Run Code ▶</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* MODE 1: Written Textarea */}
          {responseMode === 'text' && (
            <div className="space-y-3">
              {/* Browser warning if using Brave or non-supported browser */}
              {browserNotice && (
                <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>{browserNotice}</span>
                </div>
              )}

              <div className="relative">
                <textarea
                  className="input min-h-[160px] resize-y text-sm font-sans leading-relaxed"
                  placeholder="Type your answer clearly, or use the Voice Input button to dictate using your microphone..."
                  value={answerText}
                  onChange={(e) => {
                    setAnswerText(e.target.value);
                    setTranscript(e.target.value);
                  }}
                  disabled={submitting}
                />

                {/* Live listening pulsating indicator */}
                {isListening && (
                  <div className="absolute bottom-3 right-3 flex items-center gap-2 bg-rose-500/10 dark:bg-rose-950/60 border border-rose-500/30 text-rose-600 dark:text-rose-400 px-3 py-1 rounded-full text-xs font-medium animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    <span>Microphone Live — Dictating</span>
                  </div>
                )}
              </div>

              {/* Real-time Interim Live Preview while speaking */}
              {isListening && interimTranscript && (
                <div className="p-2.5 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-900/40 rounded-lg text-xs text-charcoal-700 dark:text-slate-300 italic flex items-center gap-2">
                  <Mic className="w-3.5 h-3.5 text-rose-500 shrink-0 animate-bounce" />
                  <span>Hearing: "{interimTranscript}"</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-charcoal-400">
                  Word count: {answerText.trim() ? answerText.trim().split(/\s+/).length : 0}
                </span>

                <button
                  onClick={handleSubmitAnswer}
                  disabled={submitting || !answerText.trim()}
                  className="btn-primary"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Evaluating with Gemini AI...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Submit Answer for Evaluation
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* MODE 2: Code Editor & Live Compiler Console */}
          {responseMode === 'code' && (
            <div className="space-y-4">
              {/* Code Editor Surface */}
              <div className="relative rounded-xl border border-charcoal-700 overflow-hidden bg-[#0e1626] shadow-inner">
                {/* Editor Top Bar */}
                <div className="flex items-center justify-between px-4 py-2 bg-[#090e18] border-b border-charcoal-800 text-xs">
                  <div className="flex items-center gap-2 text-slate-400 font-mono">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block"></span>
                    <span className="ml-2 text-slate-300 font-medium">solution.{selectedLanguage === 'python' ? 'py' : selectedLanguage === 'sql' ? 'sql' : 'js'}</span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                    <span>Tab size: 4</span>
                    <button
                      type="button"
                      onClick={() => setCodeContent(getBoilerplateForSkill(session?.target_skill, selectedLanguage))}
                      className="hover:text-white flex items-center gap-1 cursor-pointer"
                      title="Reset Boilerplate"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  </div>
                </div>

                {/* Editor Textarea with Syntax feel */}
                <textarea
                  className="w-full min-h-[260px] p-4 bg-[#0e1626] text-emerald-300 font-mono text-xs leading-relaxed focus:outline-none resize-y selection:bg-emerald-600/30 selection:text-white"
                  placeholder="// Write your solution code here..."
                  value={codeContent}
                  onChange={(e) => setCodeContent(e.target.value)}
                  onKeyDown={(e) => {
                    // Indent with tab key
                    if (e.key === 'Tab') {
                      e.preventDefault();
                      const target = e.currentTarget;
                      const start = target.selectionStart;
                      const end = target.selectionEnd;
                      const updated = codeContent.substring(0, start) + '    ' + codeContent.substring(end);
                      setCodeContent(updated);
                      setTimeout(() => {
                        target.selectionStart = target.selectionEnd = start + 4;
                      }, 0);
                    }
                  }}
                  disabled={submitting}
                  spellCheck={false}
                />
              </div>

              {/* Integrated Terminal & Output Console */}
              <div className="rounded-xl border border-charcoal-700 overflow-hidden bg-[#090e18]">
                {/* Console tabs */}
                <div className="flex items-center justify-between px-3 py-2 bg-[#060a12] border-b border-charcoal-800 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCompilerTab('terminal')}
                      className={`px-2.5 py-1 rounded font-medium flex items-center gap-1.5 cursor-pointer ${
                        compilerTab === 'terminal'
                          ? 'bg-charcoal-800 text-emerald-400'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Compiler Terminal</span>
                      {compilerOutput && (
                        <span
                          className={`w-2 h-2 rounded-full ${
                            compilerOutput.success ? 'bg-emerald-400' : 'bg-rose-500'
                          }`}
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setCompilerTab('input')}
                      className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                        compilerTab === 'input'
                          ? 'bg-charcoal-800 text-emerald-400'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span>Custom Input (Stdin)</span>
                    </button>
                  </div>

                  {compilerOutput && (
                    <div className="text-[11px] text-slate-400 font-mono">
                      Time: {compilerOutput.execution_time_ms}ms
                    </div>
                  )}
                </div>

                {/* Console Content */}
                <div className="p-3.5 text-xs font-mono min-h-[110px] max-h-[220px] overflow-auto">
                  {compilerTab === 'terminal' ? (
                    compilerOutput ? (
                      <div>
                        {compilerOutput.stdout && (
                          <pre className="text-slate-200 whitespace-pre-wrap">{compilerOutput.stdout}</pre>
                        )}
                        {compilerOutput.stderr && (
                          <pre className="text-rose-400 whitespace-pre-wrap mt-1">{compilerOutput.stderr}</pre>
                        )}
                      </div>
                    ) : (
                      <div className="text-slate-500 italic flex items-center gap-2 py-4 justify-center">
                        <Terminal className="w-4 h-4 opacity-40" />
                        <span>Click "Run Code ▶" above to compile and execute your solution in real time.</span>
                      </div>
                    )
                  ) : (
                    <div>
                      <textarea
                        className="w-full bg-transparent text-slate-200 focus:outline-none resize-none h-[90px]"
                        placeholder="Provide standard input lines passed to your program..."
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Code Answer Bottom Row */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2 text-xs text-charcoal-500 dark:text-slate-400">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Gemini AI evaluates code correctness, algorithmic complexity & structure.</span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleRunCode}
                    disabled={isRunningCode || !codeContent.trim()}
                    className="btn-secondary text-xs px-4 py-2"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Run Code</span>
                  </button>

                  <button
                    onClick={handleSubmitAnswer}
                    disabled={submitting || !codeContent.trim()}
                    className="btn-primary"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Evaluating Solution...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Submit Code for AI Grading
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Evaluation Result Card */}
      {lastEvaluation && (
        <div className="card border-sage-300 dark:border-sage-800 bg-white dark:bg-charcoal-800 space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-charcoal-100 dark:border-charcoal-700 pb-4">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg ${getScoreBg(lastEvaluation.overall_score)}`}>
                {lastEvaluation.overall_score.toFixed(1)}
              </div>
              <div>
                <h3 className="text-base font-semibold text-charcoal-800 dark:text-white">Answer Evaluation</h3>
                <p className="text-xs text-charcoal-500 dark:text-charcoal-400">Gemini AI scored your response</p>
              </div>
            </div>

            <button
              onClick={loadNextQuestion}
              className="btn-primary text-sm px-6"
            >
              <span>{answeredCount >= totalQuestions ? 'Finish Interview' : 'Next Question'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Detailed Criteria Scores */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Technical', val: lastEvaluation.technical_score },
              { label: 'Relevance', val: lastEvaluation.relevance_score },
              { label: 'Clarity', val: lastEvaluation.clarity_score },
              { label: 'Depth', val: lastEvaluation.depth_score },
              { label: 'Communication', val: lastEvaluation.communication_score },
            ].map(({ label, val }) => (
              <div key={label} className="bg-ivory-50 dark:bg-charcoal-900/60 p-2.5 rounded border border-charcoal-200 dark:border-charcoal-700 text-center">
                <span className="text-[11px] font-medium text-charcoal-500 dark:text-charcoal-400 uppercase block">{label}</span>
                <span className="text-sm font-bold text-charcoal-800 dark:text-white">{val.toFixed(1)}/10</span>
              </div>
            ))}
          </div>

          {/* Feedback Lists */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {lastEvaluation.strengths && lastEvaluation.strengths.length > 0 && (
              <div className="bg-sage-50/60 dark:bg-sage-950/40 p-4 rounded border border-sage-200 dark:border-sage-800/70">
                <div className="flex items-center gap-1.5 text-sage-800 dark:text-sage-300 font-semibold text-xs mb-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-600 dark:text-sage-400" />
                  <span>What You Did Well</span>
                </div>
                <ul className="space-y-1.5 text-xs text-charcoal-700 dark:text-charcoal-200">
                  {lastEvaluation.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-sage-500 font-bold">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {lastEvaluation.improvements && lastEvaluation.improvements.length > 0 && (
              <div className="bg-amber-50/60 dark:bg-amber-950/40 p-4 rounded border border-amber-200 dark:border-amber-800/70">
                <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-semibold text-xs mb-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Areas to Improve</span>
                </div>
                <ul className="space-y-1.5 text-xs text-charcoal-700 dark:text-charcoal-200">
                  {lastEvaluation.improvements.map((imp, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-amber-500 font-bold">•</span>
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Ideal Answer Toggle */}
          {lastEvaluation.ideal_answer && (
            <div className="border border-charcoal-200 dark:border-charcoal-700 rounded overflow-hidden">
              <button
                type="button"
                onClick={() => setShowIdealAnswer(!showIdealAnswer)}
                className="w-full px-4 py-2.5 bg-ivory-50 dark:bg-charcoal-900/60 flex items-center justify-between text-xs font-semibold text-charcoal-700 dark:text-charcoal-200 hover:bg-ivory-100 dark:hover:bg-charcoal-900 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-sage-600 dark:text-sage-400" />
                  <span>View Ideal Sample Answer</span>
                </div>
                {showIdealAnswer ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showIdealAnswer && (
                <div className="p-4 bg-white dark:bg-charcoal-800/90 text-xs text-charcoal-700 dark:text-charcoal-200 leading-relaxed border-t border-charcoal-200 dark:border-charcoal-700">
                  {lastEvaluation.ideal_answer}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
