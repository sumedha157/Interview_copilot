import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { profileService } from '../services/auth.service';
import { getErrorMessage, formatDate } from '../utils';
import toast from 'react-hot-toast';
import {
  User,
  Briefcase,
  Mail,
  Globe,
  Code,
  Phone,
  Save,
  Loader2,
  Calendar,
  CheckCircle2,
  Plus,
  X,
  Sparkles,
  Layers,
  Wrench,
} from 'lucide-react';

const SUGGESTED_SKILLS = [
  'Python',
  'JavaScript',
  'TypeScript',
  'React',
  'Node.js',
  'FastAPI',
  'SQL / SQLite',
  'PostgreSQL',
  'Docker',
  'Kubernetes',
  'AWS',
  'Git & GitHub',
  'REST APIs',
  'System Design',
  'Data Structures & Algorithms',
  'Machine Learning',
  'Tailwind CSS',
  'CI/CD',
  'Microservices',
  'Agile / Scrum',
  'GraphQL',
  'Redis',
];

function parseSkills(raw?: string): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export function UserProfilePage() {
  const { user, updateUser } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [targetRole, setTargetRole] = useState(user?.target_role || '');
  const [experienceLevel, setExperienceLevel] = useState(user?.experience_level || 'Beginner');
  const [bio, setBio] = useState(user?.bio || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedin_url || '');
  const [githubUrl, setGithubUrl] = useState(user?.github_url || '');

  // Skills Management State
  const [skills, setSkills] = useState<string[]>(parseSkills(user?.skills));
  const [newSkillInput, setNewSkillInput] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setTargetRole(user.target_role || '');
      setExperienceLevel(user.experience_level || 'Beginner');
      setBio(user.bio || '');
      setPhone(user.phone || '');
      setLinkedinUrl(user.linkedin_url || '');
      setGithubUrl(user.github_url || '');
      setSkills(parseSkills(user.skills));
    }
  }, [user]);

  const handleAddSkill = (skillToAdd?: string) => {
    const name = (skillToAdd || newSkillInput).trim();
    if (!name) return;

    const exists = skills.some((s) => s.toLowerCase() === name.toLowerCase());
    if (exists) {
      toast.error(`"${name}" is already in your skills.`);
      return;
    }

    setSkills((prev) => [...prev, name]);
    if (!skillToAdd) {
      setNewSkillInput('');
    }
  };

  const handleKeyDownSkill = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddSkill();
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills((prev) => prev.filter((s) => s !== skillToRemove));
  };

  const handleClearAllSkills = () => {
    if (skills.length === 0) return;
    setSkills([]);
    toast('Skills cleared. Click Save Profile to apply.', { icon: '🧹' });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await profileService.updateProfile({
        full_name: fullName,
        target_role: targetRole,
        experience_level: experienceLevel,
        bio,
        skills: JSON.stringify(skills),
        phone,
        linkedin_url: linkedinUrl,
        github_url: githubUrl,
      });
      updateUser(updated);
      toast.success('Profile and skills saved successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Page Title */}
      <div>
        <h1 className="page-title">Candidate Profile & Skills</h1>
        <p className="text-sm text-charcoal-500 mt-0.5">
          Manage your personal details, career specialization, and technical skills used by the AI Copilot to generate interview questions.
        </p>
      </div>

      {/* Account Overview Header Card */}
      <div className="card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-white to-sage-50/40 dark:from-charcoal-800 dark:to-charcoal-800/60 dark:border-charcoal-700">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-sage-200 dark:bg-sage-900/90 text-sage-800 dark:text-sage-200 text-xl font-bold flex items-center justify-center border-2 border-white dark:border-charcoal-700 shadow-sm shrink-0">
            {fullName ? fullName.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-charcoal-900 dark:text-white">{fullName || 'Candidate'}</h2>
              <span className="badge badge-sage text-[11px] px-2 py-0.5">
                {experienceLevel}
              </span>
            </div>
            <p className="text-xs text-charcoal-500 dark:text-charcoal-400">{user?.email}</p>
            <div className="flex items-center gap-3 pt-1 text-xs text-charcoal-400 dark:text-charcoal-400">
              <span className="flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5 text-sage-600 dark:text-sage-400" />
                {targetRole || 'Role not specified'}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Joined {user?.created_at ? formatDate(user.created_at) : 'Recently'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-sage-800 dark:text-sage-300 bg-sage-50 dark:bg-sage-950/70 border border-sage-200 dark:border-sage-800/80 px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-sage-600 dark:text-sage-400" />
            {skills.length} Skills Listed
          </span>
        </div>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* SKILLS & EXPERTISE CARD */}
        <div className="card space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-charcoal-100 dark:border-charcoal-700">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sage-600 dark:text-sage-400" />
              <div>
                <h2 className="section-title mb-0">Skills & Technical Competencies</h2>
                <p className="text-xs text-charcoal-500 dark:text-charcoal-400">
                  Add programming languages, frameworks, libraries, and tools you want to be interviewed on.
                </p>
              </div>
            </div>
            {skills.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllSkills}
                className="text-[11px] text-charcoal-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>

          {/* Current Skills Tags Display */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-charcoal-700 dark:text-charcoal-200">
                Your Active Skills ({skills.length})
              </label>
              <span className="text-[11px] text-charcoal-400 dark:text-charcoal-400">
                Click ‘×’ on any tag to remove
              </span>
            </div>

            {skills.length > 0 ? (
              <div className="flex flex-wrap gap-2 p-3 bg-ivory-50 dark:bg-charcoal-900/60 rounded-lg border border-charcoal-200 dark:border-charcoal-700 min-h-[56px] items-center">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white dark:bg-charcoal-800 text-charcoal-800 dark:text-charcoal-100 border border-sage-300 dark:border-sage-700 shadow-sm hover:border-sage-400 transition-all"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-charcoal-400 hover:text-rose-600 dark:hover:text-rose-400 focus:outline-hidden p-0.5 cursor-pointer"
                      title={`Remove ${skill}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-charcoal-50 dark:bg-charcoal-900/40 rounded-lg border border-dashed border-charcoal-300 dark:border-charcoal-700 text-center text-xs text-charcoal-500 dark:text-charcoal-400">
                No skills added yet. Type a skill below or select from the recommended suggestions.
              </div>
            )}
          </div>

          {/* Add Skill Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-charcoal-700 dark:text-charcoal-200">Add New Skill</label>
            <div className="flex gap-2">
              <input
                type="text"
                className="input text-xs"
                placeholder="e.g. React, Python, PostgreSQL, System Design (Press Enter to add)"
                value={newSkillInput}
                onChange={(e) => setNewSkillInput(e.target.value)}
                onKeyDown={handleKeyDownSkill}
              />
              <button
                type="button"
                onClick={() => handleAddSkill()}
                className="btn-secondary text-xs px-4 py-2 flex items-center gap-1.5 shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-sage-600 dark:text-sage-400" />
                Add Skill
              </button>
            </div>
            <span className="text-[11px] text-charcoal-400 dark:text-charcoal-400 block">
              Tip: Press <kbd className="bg-charcoal-100 dark:bg-charcoal-800 px-1 py-0.5 rounded font-mono text-[10px]">Enter</kbd> or type a comma to add multiple skills quickly.
            </span>
          </div>

          {/* Suggested Popular Skills */}
          <div className="pt-2 border-t border-charcoal-100 dark:border-charcoal-700 space-y-2">
            <label className="text-xs font-semibold text-charcoal-600 dark:text-charcoal-300 block flex items-center gap-1.5">
              <Wrench className="w-3 h-3 text-sage-600 dark:text-sage-400" />
              Suggested Popular Skills (Click to add):
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_SKILLS.map((item) => {
                const isAdded = skills.some((s) => s.toLowerCase() === item.toLowerCase());
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleAddSkill(item)}
                    disabled={isAdded}
                    className={`text-[11px] px-2.5 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer ${
                      isAdded
                        ? 'bg-sage-50 dark:bg-sage-950/70 text-sage-700 dark:text-sage-300 border border-sage-200 dark:border-sage-800/80 cursor-default opacity-60'
                        : 'bg-white dark:bg-charcoal-800 hover:bg-charcoal-50 dark:hover:bg-charcoal-700 text-charcoal-700 dark:text-charcoal-200 border border-charcoal-200 dark:border-charcoal-700 hover:border-charcoal-300'
                    }`}
                  >
                    {isAdded ? (
                      <CheckCircle2 className="w-3 h-3 text-sage-600 dark:text-sage-400" />
                    ) : (
                      <Plus className="w-3 h-3 text-charcoal-400" />
                    )}
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Professional Details Form */}
        <div className="card space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-charcoal-100 dark:border-charcoal-700">
            <User className="w-4 h-4 text-sage-600 dark:text-sage-400" />
            <h2 className="section-title mb-0">Professional Background</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input
                type="text"
                className="input text-xs"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label">Registered Email</label>
              <input
                type="email"
                className="input text-xs bg-charcoal-50 cursor-not-allowed text-charcoal-500"
                value={user?.email || ''}
                disabled
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Target Job Role</label>
              <input
                type="text"
                className="input text-xs"
                placeholder="e.g. Senior Backend Engineer"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
              />
            </div>

            <div>
              <label className="label">Experience Level</label>
              <select
                className="input text-xs"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
              >
                <option value="Beginner">Beginner (0-2 years / Intern)</option>
                <option value="Intermediate">Intermediate (2-5 years / Mid-level)</option>
                <option value="Advanced">Advanced (5+ years / Senior / Lead)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Professional Bio / Executive Summary</label>
            <textarea
              className="input min-h-[90px] resize-y text-xs leading-relaxed"
              placeholder="Brief summary of your professional background, specializations, and career achievements..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-charcoal-400" />
                Phone Number
              </label>
              <input
                type="text"
                className="input text-xs"
                placeholder="+1 555-0199"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div>
              <label className="label flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-charcoal-400" />
                LinkedIn Profile URL
              </label>
              <input
                type="url"
                className="input text-xs"
                placeholder="https://linkedin.com/in/username"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
              />
            </div>

            <div>
              <label className="label flex items-center gap-1.5">
                <Code className="w-3.5 h-3.5 text-charcoal-400" />
                GitHub Profile URL
              </label>
              <input
                type="url"
                className="input text-xs"
                placeholder="https://github.com/username"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
              />
            </div>
          </div>

          {/* Action Save Bar */}
          <div className="flex items-center justify-between pt-4 border-t border-charcoal-100 dark:border-charcoal-700">
            <span className="text-xs text-charcoal-500 dark:text-charcoal-400">
              Password and security settings are managed in{' '}
              <a href="/settings" className="text-sage-700 dark:text-sage-400 underline font-medium">
                Settings
              </a>.
            </span>
            <button
              type="submit"
              disabled={savingProfile}
              className="btn-primary text-xs px-6 py-2.5 flex items-center gap-1.5 shadow-sm"
            >
              {savingProfile ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving Profile...
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  Save Profile & Skills
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
