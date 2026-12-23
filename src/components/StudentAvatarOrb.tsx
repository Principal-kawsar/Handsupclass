import {
  Award,
  Compass,
  Crown,
  Feather,
  Flame,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Sun,
  Target,
  Zap,
} from 'lucide-react';
import { getStudentAvatar, type AvatarIconName } from '../lib/avatars';

const ICON_MAP: Record<AvatarIconName, typeof Star> = {
  Rocket,
  Zap,
  Crown,
  Star,
  Flame,
  Compass,
  Sparkles,
  Award,
  Target,
  Feather,
  Sun,
  Shield,
};

interface StudentAvatarOrbProps {
  cardNumber: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_STYLES = {
  xs: { box: 'w-7 h-7 rounded-lg', icon: 'w-3.5 h-3.5' },
  sm: { box: 'w-9 h-9 rounded-xl', icon: 'w-4 h-4' },
  md: { box: 'w-11 h-11 rounded-2xl', icon: 'w-5 h-5' },
  lg: { box: 'w-14 h-14 rounded-2xl', icon: 'w-7 h-7' },
  xl: { box: 'w-20 h-20 rounded-3xl', icon: 'w-10 h-10' },
};

export function StudentAvatarOrb({ cardNumber, size = 'md', className = '' }: StudentAvatarOrbProps) {
  const meta = getStudentAvatar(cardNumber);
  const Icon = ICON_MAP[meta.iconName];
  const dim = SIZE_STYLES[size];

  return (
    <span
      className={`inline-flex items-center justify-center bg-gradient-to-br ${meta.gradient} text-white shrink-0 icon-orb-3d ${dim.box} ${className}`}
      aria-hidden="true"
    >
      <Icon className={dim.icon} strokeWidth={2.2} />
    </span>
  );
}
