import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowRight, CheckCircle, Sparkles, Shield, BarChart3 } from 'lucide-react';

const FEATURES = [
  {
    icon: Sparkles,
    title: 'AI-Powered Questions',
    description: 'Personalized questions based on your resume, skills, and target role using Google Gemini.',
  },
  {
    icon: CheckCircle,
    title: 'Instant Evaluation',
    description: 'Get detailed feedback on every answer including scores, strengths, and improvements.',
  },
  {
    icon: BarChart3,
    title: 'Performance Analytics',
    description: 'Track your progress over time with charts and identify weak areas to focus on.',
  },
  {
    icon: Shield,
    title: 'Private & Secure',
    description: 'All your data is stored locally on your computer. No cloud dependency.',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-ivory-100">
      {/* Nav */}
      <header className="border-b border-charcoal-200 bg-white">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-sage-600 rounded flex items-center justify-center">
              <span className="text-white text-xs font-bold">AI</span>
            </div>
            <span className="text-sm font-semibold text-charcoal-800">Interview Copilot</span>
          </div>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">Sign in</Link>
                <Link to="/register" className="btn-primary">Get Started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-sage-100 text-sage-700 rounded-full text-xs font-medium mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          Powered by Google Gemini AI
        </div>
        <h1 className="text-4xl font-semibold text-charcoal-800 mb-5 leading-tight">
          Ace your next interview<br />with AI-powered preparation
        </h1>
        <p className="text-charcoal-500 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
          Upload your resume, get personalized interview questions, practice with an AI interviewer,
          and receive detailed feedback to improve your performance.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link to="/register" className="btn-primary text-base px-8 py-3">
            Start Preparing Free
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/login" className="btn-secondary text-base px-8 py-3">
            Sign In
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 pb-20">
        <div className="grid grid-cols-2 gap-5">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="card">
              <div className="w-9 h-9 bg-sage-100 rounded flex items-center justify-center mb-4">
                <Icon className="w-4.5 h-4.5 text-sage-600" />
              </div>
              <h3 className="text-sm font-semibold text-charcoal-700 mb-2">{title}</h3>
              <p className="text-sm text-charcoal-500 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-charcoal-200 bg-white py-16">
        <div className="max-w-2xl mx-auto text-center px-6">
          <h2 className="text-2xl font-semibold text-charcoal-800 mb-4">
            Ready to get interview-ready?
          </h2>
          <p className="text-charcoal-500 mb-8">
            Join thousands of candidates who use AI Interview Copilot to land their dream job.
          </p>
          <Link to="/register" className="btn-primary text-base px-8 py-3">
            Create Free Account
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-charcoal-200 py-6">
        <p className="text-center text-xs text-charcoal-400">
          © 2024 AI Interview Copilot. All data stored locally on your computer.
        </p>
      </footer>
    </div>
  );
}
