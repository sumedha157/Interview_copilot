import { cn, getScoreBg } from '../../utils';

interface ScoreBadgeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export function ScoreBadge({ score, size = 'md', showLabel = false, className }: ScoreBadgeProps) {
  const sizeClasses = {
    sm: 'w-10 h-10 text-sm',
    md: 'w-14 h-14 text-base',
    lg: 'w-18 h-18 text-xl',
  };

  return (
    <div className={cn('flex flex-col items-center gap-1', className)}>
      <div className={cn('rounded-full flex items-center justify-center font-bold', getScoreBg(score), sizeClasses[size])}>
        {score.toFixed(1)}
      </div>
      {showLabel && <span className="text-xs text-charcoal-500">/ 10</span>}
    </div>
  );
}

interface ScoreBarProps {
  label: string;
  score: number;
  className?: string;
}

export function ScoreBar({ label, score, className }: ScoreBarProps) {
  const percent = (score / 10) * 100;
  const color = score >= 8 ? 'bg-sage-500' : score >= 6 ? 'bg-amber-500' : 'bg-rose-400';

  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex justify-between items-center">
        <span className="text-xs font-medium text-charcoal-600">{label}</span>
        <span className="text-xs font-semibold text-charcoal-700">{score.toFixed(1)}</span>
      </div>
      <div className="w-full bg-charcoal-100 rounded-full h-1.5">
        <div
          className={cn('h-1.5 rounded-full transition-all', color)}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
