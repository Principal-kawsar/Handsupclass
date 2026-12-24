import { useEffect, useState } from 'react';
import {
  Bell,
  Clock,
  Dices,
  Gift,
  Heart,
  Mic,
  Smile,
  Sparkles,
  Star,
  TrafficCone,
  UserCheck,
  Users,
  Wind,
  X,
} from 'lucide-react';
import type { ClassRoster } from '../types';
import { useLanguage } from '../lib/i18n';
import { NoiseMeterTool } from './tools/NoiseMeterTool';
import { TrafficLightTool } from './tools/TrafficLightTool';
import { AttentionBellTool } from './tools/AttentionBellTool';
import { GroupMakerTool } from './tools/GroupMakerTool';
import { StarJarTool } from './tools/StarJarTool';
import { ActivityTimerTool } from './tools/ActivityTimerTool';
import { DiceCoinTool } from './tools/DiceCoinTool';
import { MysteryBoxTool } from './tools/MysteryBoxTool';
import { BrainBreakTool } from './tools/BrainBreakTool';
import { MoodCheckTool } from './tools/MoodCheckTool';
import { AttendanceTool } from './tools/AttendanceTool';
import {
  CheerBoardTool,
  ReactionBurstLayer,
  useReactionBurst,
} from './ReactionBurstLayer';

export type ClassroomToolTab =
  | 'noise'
  | 'light'
  | 'bell'
  | 'groups'
  | 'jar'
  | 'timer'
  | 'dice'
  | 'gift'
  | 'break'
  | 'mood'
  | 'cheer'
  | 'attendance';

interface ClassroomToolsModalProps {
  activeClass: ClassRoster | null;
  initialTab?: ClassroomToolTab;
  soundEnabled?: boolean;
  scannedCardNumbers?: number[];
  onClose: () => void;
}

export function ClassroomToolsModal({
  activeClass,
  initialTab = 'noise',
  soundEnabled = true,
  scannedCardNumbers = [],
  onClose,
}: ClassroomToolsModalProps) {
  const { t } = useLanguage();
  const [activeTool, setActiveTool] = useState<ClassroomToolTab>(initialTab);
  const { items: reactions, launch: launchReaction } = useReactionBurst(soundEnabled);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const tabs: Array<{
    id: ClassroomToolTab;
    label: string;
    Icon: typeof Mic;
    activeClass: string;
  }> = [
    { id: 'noise', label: t.toolNoiseTab, Icon: Mic, activeClass: 'from-emerald-500 to-teal-500' },
    { id: 'light', label: t.toolLightTab, Icon: TrafficCone, activeClass: 'from-rose-500 via-amber-500 to-emerald-500' },
    { id: 'bell', label: t.toolBellTab, Icon: Bell, activeClass: 'from-indigo-500 to-fuchsia-500' },
    { id: 'groups', label: t.toolGroupsTab, Icon: Users, activeClass: 'from-sky-500 to-indigo-600' },
    { id: 'jar', label: t.toolJarTab, Icon: Star, activeClass: 'from-amber-400 to-orange-500' },
    { id: 'timer', label: t.toolTimerTab, Icon: Clock, activeClass: 'from-cyan-500 to-blue-600' },
    { id: 'dice', label: t.toolDiceTab, Icon: Dices, activeClass: 'from-violet-500 to-fuchsia-600' },
    { id: 'gift', label: t.toolGiftTab, Icon: Gift, activeClass: 'from-rose-500 to-amber-500' },
    { id: 'break', label: t.toolBreakTab, Icon: Wind, activeClass: 'from-teal-500 to-sky-500' },
    { id: 'mood', label: t.toolMoodTab, Icon: Smile, activeClass: 'from-emerald-500 to-indigo-500' },
    { id: 'cheer', label: t.toolCheerTab, Icon: Heart, activeClass: 'from-pink-500 to-rose-500' },
    { id: 'attendance', label: t.toolAttendanceTab, Icon: UserCheck, activeClass: 'from-emerald-500 to-cyan-600' },
  ];

  return (
    <div
      className="fixed inset-0 z-[72] flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t.toolsModalTitle}
      onClick={onClose}
    >
      <ReactionBurstLayer items={reactions} />

      <div
        className="glass-surface-strong rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-900/8 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-600 via-sky-500 to-fuchsia-500 text-white flex items-center justify-center icon-orb-3d shrink-0">
              <Sparkles className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {t.toolsModalTitle}
                {activeClass && (
                  <span className="font-semibold text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    {' '}· {activeClass.name}
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                {t.toolsModalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.exit}
            className="btn-3d btn-3d-glass w-10 h-10 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tool Switcher Tabs (wrap neatly so all 11 tools are instantly visible) */}
        <div className="px-4 sm:px-5 pt-3.5 pb-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-slate-900/8 dark:bg-white/10">
            {tabs.map(({ id, label, Icon, activeClass: activeGrad }) => {
              const active = activeTool === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTool(id)}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? `bg-gradient-to-r ${activeGrad} text-white shadow-sm`
                      : 'text-slate-700 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Tool Panel */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {activeTool === 'noise' && <NoiseMeterTool soundEnabled={soundEnabled} />}
          {activeTool === 'light' && <TrafficLightTool soundEnabled={soundEnabled} />}
          {activeTool === 'bell' && <AttentionBellTool soundEnabled={soundEnabled} />}
          {activeTool === 'groups' && (
            <GroupMakerTool
              students={activeClass?.students ?? []}
              soundEnabled={soundEnabled}
            />
          )}
          {activeTool === 'jar' && (
            <StarJarTool
              classId={activeClass?.id ?? 'default'}
              soundEnabled={soundEnabled}
            />
          )}
          {activeTool === 'timer' && <ActivityTimerTool soundEnabled={soundEnabled} />}
          {activeTool === 'dice' && <DiceCoinTool soundEnabled={soundEnabled} />}
          {activeTool === 'gift' && <MysteryBoxTool soundEnabled={soundEnabled} />}
          {activeTool === 'break' && <BrainBreakTool soundEnabled={soundEnabled} />}
          {activeTool === 'mood' && <MoodCheckTool soundEnabled={soundEnabled} />}
          {activeTool === 'cheer' && <CheerBoardTool onLaunch={launchReaction} />}
          {activeTool === 'attendance' && (
            <AttendanceTool
              activeClass={activeClass}
              scannedCardNumbers={scannedCardNumbers}
              soundEnabled={soundEnabled}
            />
          )}
        </div>
      </div>
    </div>
  );
}
