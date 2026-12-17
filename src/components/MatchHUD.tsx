import { ArrowLeft, ArrowRight, Pause, Play, RefreshCw, Volume2, VolumeX, Zap } from 'lucide-react';
import { getClubName } from '../data/careerData';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  ActiveMatchState,
  EpisodeOutcome,
  Lang,
  ShotTelemetry,
  ShotType,
  SkillMoveId,
} from '../types/game';
import { ClubCrest } from './ClubCrest';

const SHOT_TYPE_ORDER: ShotType[] = ['normal', 'power', 'curve', 'low'];

interface MatchHUDProps {
  mode: 'match' | 'training';
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  muted: boolean;
  onToggleMute: () => void;
  paused: boolean;
  onTogglePause: () => void;
  matchState: ActiveMatchState | null;
  swipePoints: { x: number; y: number }[];
  swipeTelemetry: ShotTelemetry | null;
  shotType: ShotType;
  shotChargePower: number;
  onSelectShotType: (st: ShotType) => void;
  onBeginChargeShot: () => void;
  onReleaseChargeShot: () => void;
  skillCooldowns: Record<SkillMoveId, number>;
  feintToast: string | null;
  onTriggerSkill: (skill: SkillMoveId) => void;
  onTouchSteer: (steerX: number) => void;
  onTouchSprint?: (sprint: boolean) => void;
  onNextEpisode: () => void;
  onRestartMatch: () => void;
  onExitMatch: () => void;
  onFinishMatchCollect: () => void;
  // Training specific
  trainingMode?: 'shot' | 'dribble';
  trainingPhase?: 'shot' | 'dribble';
  trainingScore?: number;
  trainingStreak?: number;
  trainingLastOutcome?: EpisodeOutcome | null;
  onSwitchTrainingMode?: (m: 'shot' | 'dribble') => void;
  onNextTrainingDrill?: () => void;
}

const SKILL_LIST: { id: SkillMoveId; keyHint: string }[] = [
  { id: 'elastico', keyHint: '1' },
  { id: 'roulette', keyHint: '2' },
  { id: 'stepover', keyHint: '3' },
  { id: 'rainbow', keyHint: '4' },
  { id: 'nutmeg', keyHint: '5' },
];

export function MatchHUD({
  mode,
  lang,
  onChangeLang,
  muted,
  onToggleMute,
  paused,
  onTogglePause,
  matchState,
  swipePoints,
  swipeTelemetry,
  shotType,
  shotChargePower,
  onSelectShotType,
  onBeginChargeShot,
  onReleaseChargeShot,
  skillCooldowns,
  feintToast,
  onTriggerSkill,
  onTouchSteer,
  onTouchSprint,
  onNextEpisode,
  onRestartMatch,
  onExitMatch,
  onFinishMatchCollect,
  trainingMode = 'shot',
  trainingPhase,
  trainingScore = 0,
  trainingStreak = 0,
  trainingLastOutcome = null,
  onSwitchTrainingMode,
  onNextTrainingDrill,
}: MatchHUDProps) {
  const t = TRANSLATIONS[lang];
  const activeTrainingPhase = trainingPhase ?? trainingMode;

  const isDribblePhase =
    (mode === 'match' && matchState?.phase === 'dribble') ||
    (mode === 'training' && activeTrainingPhase === 'dribble');

  const isShotPhase =
    (mode === 'match' && matchState?.phase === 'shot') ||
    (mode === 'training' && activeTrainingPhase === 'shot');

  const currentEp = matchState?.episodes[matchState.currentEpisodeIndex];

  // Build SVG path string from normalized swipe points
  const svgPath =
    swipePoints.length >= 2
      ? swipePoints
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${(p.x * 100).toFixed(2)} ${(p.y * 100).toFixed(2)}`)
          .join(' ')
      : '';

  const playerWon =
    matchState &&
    ((matchState.playerIsHome && matchState.homeScore > matchState.awayScore) ||
      (!matchState.playerIsHome && matchState.awayScore > matchState.homeScore));
  const isDraw = matchState && matchState.homeScore === matchState.awayScore;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none flex flex-col justify-between px-3 py-3 sm:p-4 md:p-6 pt-safe pb-safe">
      {/* Real-time Swipe Curve Trail SVG Overlay */}
      {svgPath && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="fixed inset-0 w-full h-full pointer-events-none z-10"
        >
          <path
            d={svgPath}
            fill="none"
            stroke={swipeTelemetry && swipeTelemetry.power > 0.82 ? '#f59e0b' : '#34d399'}
            strokeWidth="0.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.88"
          />
        </svg>
      )}

      {/* Top Row: Scoreboard (left) & Utility Buttons (right) — strictly < 15% height, wrap-safe on 360px phones */}
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-4 relative z-20">
        {mode === 'match' && matchState ? (
          <div className="bg-[#0a101c]/90 border border-white/12 rounded-lg px-2.5 sm:px-3.5 py-1.5 sm:py-2 flex items-center gap-2 sm:gap-3.5">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <ClubCrest club={matchState.homeClub} size={22} />
              <span className="font-display font-bold text-xs sm:text-sm text-white">
                {matchState.homeClub.shortCode}
              </span>
            </div>

            <div className="font-mono-tabular font-bold text-sm sm:text-lg text-white px-1.5 sm:px-2 bg-[#141e30] rounded">
              {matchState.homeScore} : {matchState.awayScore}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-display font-bold text-xs sm:text-sm text-white">
                {matchState.awayClub.shortCode}
              </span>
              <ClubCrest club={matchState.awayClub} size={22} />
            </div>

            <div className="border-l border-white/10 pl-2 sm:pl-3 text-[11px] sm:text-xs">
              <div className="font-mono-tabular font-bold text-emerald-400">{matchState.minute}&apos;</div>
              {currentEp && (
                <div className="hidden xs:block sm:block text-[10px] sm:text-[11px] text-slate-300 font-semibold whitespace-nowrap max-w-[115px] sm:max-w-none truncate">
                  {t.episodes[currentEp.type]}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-[#0a101c]/90 border border-white/12 rounded-lg px-2.5 sm:px-4 py-1.5 sm:py-2 flex flex-wrap items-center gap-2 sm:gap-4 pointer-events-auto max-w-full">
            <div>
              <div className="hidden sm:block text-xs font-bold text-emerald-400">{t.trainingTitle}</div>
              <div className="text-[11px] sm:text-xs text-slate-300 font-mono-tabular">
                {t.trainingScore}: <strong className="text-white">{trainingScore}</strong> · {t.trainingStreak}:{' '}
                <strong className="text-amber-300">{trainingStreak}</strong>
              </div>
            </div>
            <div className="flex items-center gap-1 bg-[#121b2d] p-0.5 rounded-md">
              <button
                type="button"
                onClick={() => onSwitchTrainingMode?.('shot')}
                className={`min-h-[34px] px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold rounded cursor-pointer whitespace-nowrap ${
                  trainingMode === 'shot' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                {t.trainingModeShot}
              </button>
              <button
                type="button"
                onClick={() => onSwitchTrainingMode?.('dribble')}
                className={`min-h-[34px] px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold rounded cursor-pointer whitespace-nowrap ${
                  trainingMode === 'dribble' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                {t.trainingModeDribble}
              </button>
            </div>
          </div>
        )}

        {/* Top-right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto ml-auto">
          <div className="hidden sm:flex items-center gap-0.5 bg-[#0a101c]/90 border border-white/12 rounded-lg p-1">
            <button
              type="button"
              onClick={() => onChangeLang('ru')}
              className={`px-2 py-1 text-xs font-semibold rounded cursor-pointer ${
                lang === 'ru' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              RU
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('uk')}
              className={`px-2 py-1 text-xs font-semibold rounded cursor-pointer ${
                lang === 'uk' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              UA
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.unmuteAudio : t.muteAudio}
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg bg-[#0a101c]/90 border border-white/12 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {mode === 'training' ? (
            <>
              <button
                type="button"
                onClick={onNextTrainingDrill}
                aria-label={t.newTargetBtn}
                className="px-2.5 sm:px-3 h-10 sm:h-9 rounded-lg bg-[#0a101c]/90 border border-white/12 text-xs font-semibold text-amber-300 hover:text-amber-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t.newTargetBtn}</span>
              </button>
              <button
                type="button"
                onClick={onExitMatch}
                className="px-3 h-10 sm:h-9 rounded-lg bg-[#0a101c]/90 border border-white/12 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer whitespace-nowrap"
              >
                {t.trainingBack}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={t.pauseTitle}
              className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg bg-[#0a101c]/90 border border-white/12 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Center Non-Blocking Feedback Toast (Feint / Outcome) */}
      <div className="my-auto flex flex-col items-center justify-center gap-3 relative z-20">
        {feintToast && (
          <div className="bg-[#0a101c]/90 border border-emerald-400/50 px-5 py-2 rounded-lg text-emerald-300 font-display text-xl font-bold tracking-wide">
            {feintToast}
          </div>
        )}

        {mode === 'match' && matchState?.phase === 'resolving' && matchState.lastOutcome && (
          <div className="pointer-events-auto bg-[#0b1220]/95 border border-white/15 rounded-xl px-7 py-5 text-center max-w-md">
            <div
              className={`font-display text-3xl font-bold mb-1 ${
                matchState.lastOutcome === 'goal'
                  ? 'text-emerald-400'
                  : matchState.lastOutcome === 'post'
                  ? 'text-amber-300'
                  : 'text-rose-400'
              }`}
            >
              {matchState.commentary}
            </div>
            <button
              type="button"
              onClick={onNextEpisode}
              className="mt-4 px-6 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer transition-colors"
            >
              {t.nextEpisode}
            </button>
          </div>
        )}

        {mode === 'training' && trainingLastOutcome && (
          <div className="bg-[#0b1220]/90 border border-white/15 rounded-lg px-5 py-2.5 text-center">
            <span
              className={`font-display text-xl font-bold ${
                trainingLastOutcome === 'goal' ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {trainingLastOutcome === 'goal'
                ? t.outcomeGoal
                : trainingLastOutcome === 'saved'
                ? t.outcomeSaved
                : trainingLastOutcome === 'post'
                ? t.outcomePost
                : trainingLastOutcome === 'tackled'
                ? t.outcomeTackled
                : t.outcomeMissed}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Dock: Dribble Skill Controls or Shot Swipe Hint */}
      <div className="flex flex-col items-center gap-1.5 sm:gap-2 relative z-20">
        {isDribblePhase && (
          <div className="pointer-events-auto flex flex-col items-center gap-2 w-full max-w-2xl">
            {/* Skill Moves Row */}
            <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap">
              {SKILL_LIST.map((sk) => {
                const cd = skillCooldowns[sk.id] || 0;
                const ready = cd <= 0.01;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    disabled={!ready}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTriggerSkill(sk.id);
                    }}
                    className={`min-h-[40px] sm:min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                      ready
                        ? 'bg-[#0c1424]/92 border-emerald-500/45 text-white hover:bg-emerald-500 hover:text-slate-950 active:bg-emerald-500 active:text-slate-950'
                        : 'bg-[#090d16]/85 border-white/5 text-slate-500'
                    }`}
                  >
                    <span className="hidden sm:inline font-mono-tabular text-[11px] text-amber-300">{sk.keyHint}</span>
                    <span>{ready ? t.skillMoves[sk.id] : `${cd.toFixed(1)}s`}</span>
                  </button>
                );
              })}
            </div>

            {/* Thumb-Zone Steer & Sprint Controls */}
            <div className="flex items-center justify-center gap-2.5 w-full">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onTouchSteer(-1);
                }}
                onPointerUp={() => onTouchSteer(0)}
                onPointerLeave={() => onTouchSteer(0)}
                onPointerCancel={() => onTouchSteer(0)}
                className="touch-none min-w-[56px] sm:min-w-[46px] min-h-[46px] sm:min-h-[42px] rounded-lg bg-[#0b1220]/92 border border-white/15 text-white flex items-center justify-center hover:border-emerald-400 active:bg-emerald-500/25 cursor-pointer"
                aria-label="Left"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onTouchSprint?.(true);
                }}
                onPointerUp={() => onTouchSprint?.(false)}
                onPointerLeave={() => onTouchSprint?.(false)}
                onPointerCancel={() => onTouchSprint?.(false)}
                className="touch-none min-h-[46px] sm:min-h-[42px] px-4 rounded-lg bg-[#0b1220]/92 border border-amber-400/40 text-amber-300 font-semibold text-xs flex items-center justify-center gap-1.5 active:bg-amber-400 active:text-slate-950 cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-4 h-4" />
                <span>{t.sprintBtn}</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onTouchSteer(1);
                }}
                onPointerUp={() => onTouchSteer(0)}
                onPointerLeave={() => onTouchSteer(0)}
                onPointerCancel={() => onTouchSteer(0)}
                className="touch-none min-w-[56px] sm:min-w-[46px] min-h-[46px] sm:min-h-[42px] rounded-lg bg-[#0b1220]/92 border border-white/15 text-white flex items-center justify-center hover:border-emerald-400 active:bg-emerald-500/25 cursor-pointer"
                aria-label="Right"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            <div className="text-[11px] text-slate-300 bg-[#090d16]/85 px-3 py-1 rounded text-center">
              <span className="sm:hidden">{t.mobileDribbleHint}</span>
              <span className="hidden sm:inline">{t.dribbleControlsHint}</span>
            </div>
          </div>
        )}

        {isShotPhase && (
          <div className="pointer-events-auto flex flex-col items-center gap-2 w-full max-w-2xl">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="flex items-center gap-1 bg-[#0a101c]/92 border border-white/12 rounded-lg p-1 max-w-full overflow-x-auto">
                {SHOT_TYPE_ORDER.map((st) => {
                  const active = shotType === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectShotType(st);
                      }}
                      className={`min-h-[38px] sm:min-h-[34px] px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? st === 'power'
                            ? 'bg-amber-400 text-slate-950'
                            : st === 'curve'
                            ? 'bg-sky-400 text-slate-950'
                            : st === 'low'
                            ? 'bg-lime-400 text-slate-950'
                            : 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {t.shotTypes[st]}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onBeginChargeShot();
                }}
                onPointerUp={onReleaseChargeShot}
                onPointerLeave={onReleaseChargeShot}
                onPointerCancel={onReleaseChargeShot}
                className={`touch-none min-h-[44px] sm:min-h-[40px] px-5 py-2 rounded-lg font-display font-bold text-xs sm:text-sm tracking-wide uppercase transition-colors cursor-pointer border whitespace-nowrap ${
                  shotChargePower > 0.05
                    ? 'bg-amber-400 border-amber-300 text-slate-950'
                    : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-400 text-slate-950'
                }`}
              >
                {t.shootHoldBtn}
              </button>
            </div>

            {(shotChargePower > 0.02 || (swipeTelemetry && swipeTelemetry.power > 0.1)) && (
              <div className="bg-[#0a101c]/92 border border-white/12 px-4 py-1.5 rounded-lg text-xs font-mono-tabular flex items-center gap-3">
                <span className="text-slate-300">{t.shotPowerLabel}</span>
                <div className="w-24 sm:w-28 h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-none ${
                      (shotChargePower || swipeTelemetry?.power || 0) > 0.82
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                    }`}
                    style={{
                      width: `${Math.round(
                        Math.max(shotChargePower, swipeTelemetry?.power ?? 0) * 100
                      )}%`,
                    }}
                  />
                </div>
                <span className="text-emerald-400 w-9 text-right">
                  {Math.round(Math.max(shotChargePower, swipeTelemetry?.power ?? 0) * 100)}%
                </span>
                {swipeTelemetry && swipeTelemetry.power > 0.1 && (
                  <span className="text-amber-300">
                    CURVE {Math.round(swipeTelemetry.curve * 100)}%
                  </span>
                )}
              </div>
            )}

            <div className="text-[11px] sm:text-xs text-slate-200 bg-[#090d16]/88 border border-white/10 px-3.5 py-1 rounded-lg text-center">
              <span className="sm:hidden">{t.mobileShotHint}</span>
              <span className="hidden sm:inline">{t.shotControlsHint}</span>
            </div>
          </div>
        )}
      </div>

      {/* Pause Modal */}
      {paused && (
        <div className="fixed inset-0 z-30 pointer-events-auto bg-[#070b12]/88 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#101726] border border-white/15 rounded-xl p-6 text-center space-y-3">
            <h3 className="font-display text-2xl font-bold text-white mb-3">{t.pauseTitle}</h3>

            <div className="flex items-center justify-center gap-1.5 bg-[#090e18] border border-white/10 rounded-lg p-1 mb-2">
              <button
                type="button"
                onClick={() => onChangeLang('ru')}
                className={`flex-1 min-h-[38px] text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'ru' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Русский
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('uk')}
                className={`flex-1 min-h-[38px] text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'uk' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Українська
              </button>
            </div>

            <button
              type="button"
              onClick={onTogglePause}
              className="w-full min-h-[46px] py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{t.resumeMatch}</span>
            </button>
            <button
              type="button"
              onClick={onRestartMatch}
              className="w-full min-h-[46px] py-3 rounded-lg bg-[#192338] hover:bg-[#22304d] text-white font-semibold text-sm cursor-pointer"
            >
              {t.restartMatch}
            </button>
            <button
              type="button"
              onClick={onExitMatch}
              className="w-full min-h-[46px] py-3 rounded-lg bg-transparent border border-white/15 hover:border-rose-400/50 text-slate-300 hover:text-rose-300 font-semibold text-sm cursor-pointer"
            >
              {t.exitToHub}
            </button>
          </div>
        </div>
      )}

      {/* Full-Time Summary Modal */}
      {mode === 'match' && matchState?.phase === 'finished' && (
        <div className="fixed inset-0 z-30 pointer-events-auto bg-[#070b12]/90 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#101726] border border-white/15 rounded-xl p-6 md:p-7 text-center">
            <div className="text-xs text-slate-400 uppercase tracking-wider mb-1">{t.fullTimeTitle}</div>
            <div
              className={`font-display text-3xl font-bold mb-5 ${
                playerWon ? 'text-emerald-400' : isDraw ? 'text-amber-300' : 'text-rose-400'
              }`}
            >
              {playerWon ? t.victoryLabel : isDraw ? t.drawLabel : t.defeatLabel}
            </div>

            <div className="flex items-center justify-center gap-5 py-4 px-3 bg-[#090e18] rounded-lg border border-white/10 mb-5">
              <div className="flex flex-col items-center">
                <ClubCrest club={matchState.homeClub} size={42} />
                <span className="text-xs text-slate-300 mt-1">{getClubName(matchState.homeClub, lang)}</span>
              </div>
              <div className="font-mono-tabular text-3xl font-bold text-white">
                {matchState.homeScore} : {matchState.awayScore}
              </div>
              <div className="flex flex-col items-center">
                <ClubCrest club={matchState.awayClub} size={42} />
                <span className="text-xs text-slate-300 mt-1">{getClubName(matchState.awayClub, lang)}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-6 text-sm">
              <div className="bg-[#0b101b] p-3 rounded-lg">
                <div className="text-[11px] text-slate-400">{t.goalsScored}</div>
                <div className="font-mono-tabular font-bold text-white text-lg">{matchState.playerGoals}</div>
              </div>
              <div className="bg-[#0b101b] p-3 rounded-lg">
                <div className="text-[11px] text-slate-400">{t.feintsCompleted}</div>
                <div className="font-mono-tabular font-bold text-emerald-400 text-lg">{matchState.feintsLanded}</div>
              </div>
              <div className="bg-[#0b101b] p-3 rounded-lg">
                <div className="text-[11px] text-slate-400">{t.matchRating}</div>
                <div className="font-mono-tabular font-bold text-amber-300 text-lg">
                  {matchState.rating.toFixed(1)}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onFinishMatchCollect}
              className="w-full py-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer transition-colors"
            >
              {t.collectAndContinue}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
