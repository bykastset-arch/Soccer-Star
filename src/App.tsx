import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CareerHub } from './components/CareerHub';
import { MatchHUD } from './components/MatchHUD';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TitleOverlay } from './components/TitleOverlay';
import {
  buildInitialMatchState,
  calculateOvr,
  CLUBS,
  createDefaultCareer,
  createInitialStandings,
  getClubById,
  getEffectiveAttributes,
  getFanMultiplier,
  getUpgradeCost,
  LEAGUES,
  SHOP_ITEMS,
  SPONSORS,
} from './data/careerData';
import { TRANSLATIONS } from './i18n/translations';
import { SoccerEngine } from './three/SoccerEngine';
import type {
  ActiveMatchState,
  AppScreen,
  AttributeKey,
  CareerSave,
  EpisodeOutcome,
  Lang,
  PlayerAppearance,
  PlayerPosition,
  ShopItem,
  ShotTelemetry,
  ShotType,
  Sponsor,
  SkillMoveId,
  TransferOffer,
} from './types/game';

const STORAGE_CAREER_KEY = 'soccer_star_3d_career_v1';
const STORAGE_LANG_KEY = 'soccer_star_3d_lang_v1';

function loadInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === 'ru' || saved === 'uk') return saved;
    if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('uk')) {
      return 'uk';
    }
  } catch {
    // ignore storage errors
  }
  return 'ru';
}

function loadCareer(): CareerSave | null {
  try {
    const raw = localStorage.getItem(STORAGE_CAREER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CareerSave;
  } catch {
    return null;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SoccerEngine | null>(null);

  const [lang, setLang] = useState<Lang>(loadInitialLang);
  const [muted, setMuted] = useState(false);
  const [screen, setScreen] = useState<AppScreen>('title');
  const [career, setCareer] = useState<CareerSave | null>(loadCareer);
  const [showCreatorModal, setShowCreatorModal] = useState(false);
  const [webglError, setWebglError] = useState(false);

  // Match & Training UI states
  const [matchState, setMatchState] = useState<ActiveMatchState | null>(null);
  const [paused, setPaused] = useState(false);
  const [swipePoints, setSwipePoints] = useState<{ x: number; y: number }[]>([]);
  const [swipeTelemetry, setSwipeTelemetry] = useState<ShotTelemetry | null>(null);
  const [shotType, setShotType] = useState<ShotType>('normal');
  const [shotChargePower, setShotChargePower] = useState(0);
  const [skillCooldowns, setSkillCooldowns] = useState<Record<SkillMoveId, number>>({
    elastico: 0,
    roulette: 0,
    stepover: 0,
    rainbow: 0,
    nutmeg: 0,
  });
  const [feintToast, setFeintToast] = useState<string | null>(null);

  // Training state
  const [trainingMode, setTrainingMode] = useState<'shot' | 'dribble'>('shot');
  const [trainingPhase, setTrainingPhase] = useState<'shot' | 'dribble'>('shot');
  const [trainingScore, setTrainingScore] = useState(0);
  const [trainingStreak, setTrainingStreak] = useState(0);
  const [trainingOutcome, setTrainingOutcome] = useState<EpisodeOutcome | null>(null);

  // Refs for engine callbacks to read latest React state without re-creating WebGL
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const langRef = useRef(lang);
  langRef.current = lang;
  const trainingModeRef = useRef(trainingMode);
  trainingModeRef.current = trainingMode;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    if (!career) return;
    try {
      localStorage.setItem(STORAGE_CAREER_KEY, JSON.stringify(career));
    } catch {
      // ignore
    }
  }, [career]);

  const showToast = useCallback((text: string) => {
    setFeintToast(text);
    window.setTimeout(() => {
      setFeintToast((cur) => (cur === text ? null : cur));
    }, 1400);
  }, []);

  // Mount isolated 3D WebGL engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: SoccerEngine;
    try {
      engine = new SoccerEngine(mount);
      engineRef.current = engine;
    } catch {
      setWebglError(true);
      return;
    }

    const initCareer = loadCareer() || createDefaultCareer();
    const club = getClubById(initCareer.clubId);
    const opp = CLUBS[1];
    engine.configureActors(
      club,
      opp,
      initCareer.appearance,
      initCareer.jerseyNumber,
      getEffectiveAttributes(initCareer)
    );
    engine.startTitleScene();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const unlockAudio = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  // Keep engine callbacks synced to latest state
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    engine.setCallbacks({
      onSwipePreview: (pts, telemetry) => {
        setSwipePoints([...pts]);
        setSwipeTelemetry(telemetry);
      },
      onShotCharge: (power) => {
        setShotChargePower(power);
      },
      onShotLaunched: () => {
        setShotChargePower(0);
      },
      onSkillCooldowns: (cds) => {
        setSkillCooldowns(cds);
      },
      onFeintTriggered: (skill, dodged) => {
        const t = TRANSLATIONS[langRef.current];
        if (dodged) {
          const msg =
            skill === 'nutmeg'
              ? t.nutmegBonus
              : skill === 'rainbow'
              ? t.rainbowBonus
              : `${t.feintSuccess} (${t.skillMoves[skill]})`;
          showToast(msg);
          if (screenRef.current === 'match') {
            setMatchState((prev) =>
              prev
                ? {
                    ...prev,
                    feintsLanded: prev.feintsLanded + 1,
                    rating: Math.min(10, prev.rating + 0.35),
                  }
                : prev
            );
          }
        }
      },
      onDribbleSuccess: () => {
        if (screenRef.current === 'match') {
          setMatchState((prev) =>
            prev
              ? {
                  ...prev,
                  phase: 'shot',
                  dribblesWon: prev.dribblesWon + 1,
                  rating: Math.min(10, prev.rating + 0.3),
                }
              : prev
          );
        } else if (screenRef.current === 'training') {
          setTrainingPhase('shot');
        }
      },
      onEpisodeResolved: (outcome, isTopCorner) => {
        const t = TRANSLATIONS[langRef.current];

        if (screenRef.current === 'training') {
          setTrainingOutcome(outcome);
          if (outcome === 'goal') {
            setTrainingScore((s) => s + (isTopCorner ? 25 : 15));
            setTrainingStreak((st) => st + 1);
            // Reward small career cash & XP during training
            setCareer((prev) =>
              prev ? { ...prev, cash: prev.cash + (isTopCorner ? 45 : 25), xp: prev.xp + 20 } : prev
            );
          } else {
            setTrainingStreak(0);
          }
          window.setTimeout(() => {
            if (screenRef.current !== 'training') return;
            setTrainingOutcome(null);
            if (trainingModeRef.current === 'shot') {
              setTrainingPhase('shot');
              engine.startTrainingShot(
                19 + Math.random() * 7,
                (Math.random() - 0.5) * 34,
                Math.random() > 0.25,
                0.62
              );
            } else {
              setTrainingPhase('dribble');
              engine.startTrainingDribble(2 + Math.floor(Math.random() * 2));
            }
          }, 1700);
          return;
        }

        // Active Match resolution
        setMatchState((prev) => {
          if (!prev) return prev;
          const isGoal = outcome === 'goal';
          const isFreeKickGoal =
            isGoal && prev.episodes[prev.currentEpisodeIndex]?.type === 'free_kick';
          const newHome = prev.homeScore + (isGoal && prev.playerIsHome ? 1 : 0);
          const newAway = prev.awayScore + (isGoal && !prev.playerIsHome ? 1 : 0);
          const ratingDelta = isGoal ? (isTopCorner ? 1.1 : 0.85) : outcome === 'tackled' ? -0.35 : 0.05;

          const commentary =
            outcome === 'goal'
              ? isTopCorner
                ? t.outcomeTopCorner
                : t.outcomeGoal
              : outcome === 'saved'
              ? t.outcomeSaved
              : outcome === 'post'
              ? t.outcomePost
              : outcome === 'tackled'
              ? t.outcomeTackled
              : t.outcomeMissed;

          return {
            ...prev,
            homeScore: newHome,
            awayScore: newAway,
            playerGoals: prev.playerGoals + (isGoal ? 1 : 0),
            freeKicksScored: prev.freeKicksScored + (isFreeKickGoal ? 1 : 0),
            shotsTaken: outcome === 'tackled' ? prev.shotsTaken : prev.shotsTaken + 1,
            shotsOnTarget:
              outcome === 'goal' || outcome === 'saved' ? prev.shotsOnTarget + 1 : prev.shotsOnTarget,
            lastOutcome: outcome,
            commentary,
            rating: Math.max(5.0, Math.min(10.0, prev.rating + ratingDelta)),
            phase: 'resolving',
          };
        });
      },
    });
  }, [showToast]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const startMatchFlow = useCallback(
    (isQuickMatch: boolean) => {
      const engine = engineRef.current;
      if (!engine) return;
      soundEngine.playWhistle(false);

      const mState = buildInitialMatchState(career, isQuickMatch, lang);
      const pClub = mState.playerIsHome ? mState.homeClub : mState.awayClub;
      const oppClub = mState.playerIsHome ? mState.awayClub : mState.homeClub;
      const baseCareer = career || createDefaultCareer();

      engine.configureActors(
        pClub,
        oppClub,
        baseCareer.appearance,
        baseCareer.jerseyNumber,
        getEffectiveAttributes(baseCareer)
      );
      setMatchState(mState);
      setPaused(false);
      engine.setPaused(false);
      setScreen('match');
      engine.startEpisode(mState.episodes[0]);
    },
    [career, lang]
  );

  const startTrainingFlow = useCallback(
    (mode: 'shot' | 'dribble' = 'shot') => {
      const engine = engineRef.current;
      if (!engine) return;
      const baseCareer = career || createDefaultCareer();
      const club = getClubById(baseCareer.clubId);
      const opp = CLUBS.find((c) => c.id !== club.id) || CLUBS[1];

      engine.configureActors(
        club,
        opp,
        baseCareer.appearance,
        baseCareer.jerseyNumber,
        getEffectiveAttributes(baseCareer)
      );
      setTrainingMode(mode);
      setTrainingPhase(mode);
      setTrainingScore(0);
      setTrainingStreak(0);
      setTrainingOutcome(null);
      setPaused(false);
      engine.setPaused(false);
      setScreen('training');

      if (mode === 'shot') {
        engine.startTrainingShot(22, -12, true, 0.62);
      } else {
        engine.startTrainingDribble(3);
      }
    },
    [career]
  );

  const handleNextEpisode = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    soundEngine.playClick();

    setMatchState((prev) => {
      if (!prev) return prev;
      const nextIdx = prev.currentEpisodeIndex + 1;

      // Simulate occasional opponent/teammate goal between moments
      let simHome = prev.homeScore;
      let simAway = prev.awayScore;
      const oppStrength = (prev.playerIsHome ? prev.awayClub.rating : prev.homeClub.rating) / 100;
      if (Math.random() < oppStrength * 0.28) {
        if (prev.playerIsHome) simAway += 1;
        else simHome += 1;
      }

      if (nextIdx >= prev.episodes.length) {
        soundEngine.playWhistle(true);
        return {
          ...prev,
          homeScore: simHome,
          awayScore: simAway,
          minute: 90,
          phase: 'finished',
        };
      }

      const nextEp = prev.episodes[nextIdx];
      const nextPhase =
        nextEp.type === 'dribble_to_shot' || nextEp.type === 'one_on_one' ? 'dribble' : 'shot';

      window.setTimeout(() => {
        engine.startEpisode(nextEp);
      }, 0);

      return {
        ...prev,
        homeScore: simHome,
        awayScore: simAway,
        currentEpisodeIndex: nextIdx,
        minute: nextEp.minute,
        phase: nextPhase,
        lastOutcome: null,
      };
    });
  }, []);

  const handleFinishMatchCollect = useCallback(() => {
    soundEngine.playClick();
    const m = matchState;
    if (!m) return;

    if (m.isQuickMatch || !career) {
      setMatchState(null);
      setScreen('title');
      engineRef.current?.startTitleScene();
      return;
    }

    // Update career progression, standings, cash, fans, trophies
    const playerClub = getClubById(career.clubId);
    const playerScore = m.playerIsHome ? m.homeScore : m.awayScore;
    const oppScore = m.playerIsHome ? m.awayScore : m.homeScore;
    const won = playerScore > oppScore;
    const draw = playerScore === oppScore;

    const sponsor = SPONSORS.find((s) => s.id === career.activeSponsorId);
    const cashEarned =
      playerClub.wagePerMatch +
      (won ? playerClub.winBonus : draw ? Math.round(playerClub.winBonus * 0.35) : 0) +
      (sponsor ? sponsor.cashPerMatch + m.playerGoals * sponsor.goalBonus : 0);

    const fanMult = getFanMultiplier(career);
    const rawFans = 120 + m.playerGoals * 180 + m.feintsLanded * 45 + (won ? 160 : 40);
    const fansEarned = Math.round(rawFans * fanMult);

    // Update league standings (player match + AI clubs matchday simulation)
    const leagueRows = [...(career.standings[career.leagueId] || [])].map((r) => ({ ...r }));
    const leagueClubs = CLUBS.filter((c) => c.leagueId === career.leagueId);
    const oppClub = m.playerIsHome ? m.awayClub : m.homeClub;

    const applyResult = (idA: string, gA: number, idB: string, gB: number) => {
      const rowA = leagueRows.find((r) => r.clubId === idA);
      const rowB = leagueRows.find((r) => r.clubId === idB);
      if (!rowA || !rowB) return;
      rowA.played += 1;
      rowB.played += 1;
      rowA.gf += gA;
      rowA.ga += gB;
      rowB.gf += gB;
      rowB.ga += gA;
      if (gA > gB) {
        rowA.won += 1;
        rowA.points += 3;
        rowB.lost += 1;
      } else if (gB > gA) {
        rowB.won += 1;
        rowB.points += 3;
        rowA.lost += 1;
      } else {
        rowA.drawn += 1;
        rowB.drawn += 1;
        rowA.points += 1;
        rowB.points += 1;
      }
    };

    applyResult(career.clubId, playerScore, oppClub.id, oppScore);
    const otherClubs = leagueClubs.filter((c) => c.id !== career.clubId && c.id !== oppClub.id);
    for (let i = 0; i < otherClubs.length - 1; i += 2) {
      const a = otherClubs[i];
      const b = otherClubs[i + 1];
      const gA = Math.floor(Math.random() * 3 + (a.rating > b.rating ? 0.6 : 0.2));
      const gB = Math.floor(Math.random() * 3 + (b.rating > a.rating ? 0.6 : 0.2));
      applyResult(a.id, gA, b.id, gB);
    }

    const newGoals = career.stats.goals + m.playerGoals;
    const newFeints = career.stats.feintsLanded + m.feintsLanded;
    const newFreeKicks = career.stats.freeKicksScored + m.freeKicksScored;
    const newFans = career.fans + fansEarned;
    const ovr = calculateOvr(getEffectiveAttributes(career));

    const trophies = new Set(career.trophies);
    if (newGoals >= 1) trophies.add('tr_first_goal');
    if (m.playerGoals >= 3) trophies.add('tr_hattrick');
    if (newFeints >= 10) trophies.add('tr_feint_10');
    if (newFreeKicks >= 5) trophies.add('tr_freekick_5');
    if (newFans >= 10000) trophies.add('tr_fans_10k');
    if (m.rating >= 9.5) trophies.add('tr_rating_95');
    if (ovr >= 80) trophies.add('tr_ovr_80');

    const staminaFactor = Math.max(0.55, 1.15 - career.attributes.stamina / 160);
    const energyLoss = Math.round(18 * staminaFactor);

    const updated: CareerSave = {
      ...career,
      matchday: career.matchday + 1,
      energy: Math.max(5, career.energy - energyLoss),
      cash: career.cash + cashEarned,
      fans: newFans,
      xp: career.xp + 120 + m.playerGoals * 60,
      level: 1 + Math.floor((career.xp + 120) / 400),
      contractRemaining: Math.max(0, career.contractRemaining - 1),
      standings: { ...career.standings, [career.leagueId]: leagueRows },
      stats: {
        ...career.stats,
        matchesPlayed: career.stats.matchesPlayed + 1,
        goals: newGoals,
        dribblesCompleted: career.stats.dribblesCompleted + m.dribblesWon,
        feintsLanded: newFeints,
        freeKicksScored: newFreeKicks,
        wins: career.stats.wins + (won ? 1 : 0),
        bestRating: Math.max(career.stats.bestRating, m.rating),
      },
      trophies: Array.from(trophies),
      recentMatches: [
        {
          id: `m_${Date.now()}`,
          season: career.season,
          matchday: career.matchday,
          opponentId: oppClub.id,
          isHome: m.playerIsHome,
          homeScore: m.homeScore,
          awayScore: m.awayScore,
          playerGoals: m.playerGoals,
          playerAssists: m.playerAssists,
          rating: m.rating,
          cashEarned,
          fansEarned,
        },
        ...career.recentMatches.slice(0, 12),
      ],
    };

    setCareer(updated);
    setMatchState(null);
    setScreen('career');
    engineRef.current?.startTitleScene();
  }, [career, matchState]);

  // Global keyboard shortcuts (Enter/Space on Title, Esc Pause in Match)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen === 'title' && !showCreatorModal && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        if (career) {
          setScreen('career');
        } else {
          setCareer(createDefaultCareer());
          setShowCreatorModal(true);
          setScreen('career');
        }
      } else if (screen === 'match' && e.code === 'Escape') {
        setPaused((p) => {
          const next = !p;
          engineRef.current?.setPaused(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, career, showCreatorModal]);

  const t = TRANSLATIONS[lang];

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#090d14]">
      {/* Isolated WebGL mount container — React HUD overlays sit as siblings */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {webglError && (
        <div className="fixed inset-0 z-50 bg-[#090d14] flex items-center justify-center p-6 text-center">
          <div className="max-w-sm bg-[#101726] border border-white/15 rounded-xl p-6 space-y-2">
            <h2 className="font-display text-xl font-bold text-white">{t.webglErrorTitle}</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{t.webglErrorDesc}</p>
          </div>
        </div>
      )}

      {screen === 'title' && (
        <TitleOverlay
          lang={lang}
          onChangeLang={(l) => {
            soundEngine.playClick();
            setLang(l);
          }}
          muted={muted}
          onToggleMute={handleToggleMute}
          hasCareer={Boolean(career)}
          career={career}
          onContinueCareer={() => {
            soundEngine.playClick();
            setScreen('career');
          }}
          onNewCareer={() => {
            soundEngine.playClick();
            if (!career) setCareer(createDefaultCareer());
            setShowCreatorModal(true);
            setScreen('career');
          }}
          onQuickMatch={() => startMatchFlow(true)}
          onTraining={() => startTrainingFlow('shot')}
        />
      )}

      {screen === 'career' && career && (
        <CareerHub
          career={career}
          lang={lang}
          onChangeLang={(l) => {
            soundEngine.playClick();
            setLang(l);
          }}
          onBackToTitle={() => {
            soundEngine.playClick();
            setScreen('title');
            engineRef.current?.startTitleScene();
          }}
          onPlayMatch={() => startMatchFlow(false)}
          onRestRecover={() => {
            soundEngine.playClick();
            setCareer((prev) => (prev ? { ...prev, energy: Math.min(100, prev.energy + 35) } : prev));
          }}
          onUpgradeAttr={(key: AttributeKey) => {
            soundEngine.playClick();
            setCareer((prev) => {
              if (!prev) return prev;
              const cur = prev.attributes[key];
              const cost = getUpgradeCost(cur);
              if (cur >= 99 || prev.cash < cost) return prev;
              return {
                ...prev,
                cash: prev.cash - cost,
                attributes: { ...prev.attributes, [key]: cur + 1 },
              };
            });
          }}
          onOpenTraining={() => startTrainingFlow('shot')}
          onAcceptTransfer={(offer: TransferOffer) => {
            soundEngine.playClick();
            const targetClub = getClubById(offer.clubId);
            setCareer((prev) =>
              prev
                ? {
                    ...prev,
                    clubId: targetClub.id,
                    leagueId: targetClub.leagueId,
                    matchday: 1,
                    cash: prev.cash + offer.signingBonus,
                    contractRemaining: offer.contractMatches,
                    standings: createInitialStandings(),
                  }
                : prev
            );
          }}
          onSignSponsor={(sp: Sponsor) => {
            soundEngine.playClick();
            setCareer((prev) => (prev ? { ...prev, activeSponsorId: sp.id } : prev));
          }}
          onBuyItem={(item: ShopItem) => {
            soundEngine.playClick();
            setCareer((prev) => {
              if (!prev || prev.cash < item.price) return prev;
              if (item.category === 'energy') {
                return {
                  ...prev,
                  cash: prev.cash - item.price,
                  energy: Math.min(100, prev.energy + (item.energyRestore || 40)),
                };
              }
              const nextOwned = [...prev.ownedItemIds, item.id];
              return {
                ...prev,
                cash: prev.cash - item.price,
                ownedItemIds: nextOwned,
                equippedBootsId: item.category === 'boots' ? item.id : prev.equippedBootsId,
                appearance:
                  item.category === 'boots' && item.bootColor
                    ? { ...prev.appearance, bootColor: item.bootColor }
                    : prev.appearance,
              };
            });
          }}
          onEquipBoots={(itemId: string) => {
            soundEngine.playClick();
            const boot = SHOP_ITEMS.find((i) => i.id === itemId);
            setCareer((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                equippedBootsId: itemId,
                appearance: boot?.bootColor
                  ? { ...prev.appearance, bootColor: boot.bootColor }
                  : prev.appearance,
              };
            });
          }}
          onAdvanceSeason={() => {
            soundEngine.playClick();
            setCareer((prev) => {
              if (!prev) return prev;
              const rows = [...(prev.standings[prev.leagueId] || [])].sort(
                (a, b) => b.points - a.points || b.gf - b.ga - (a.gf - a.ga)
              );
              const rank = rows.findIndex((r) => r.clubId === prev.clubId) + 1;
              const curTier = LEAGUES.find((l) => l.id === prev.leagueId)?.tier || 1;
              const trophies = new Set(prev.trophies);
              if (rank === 1) trophies.add('tr_league_champ');

              let nextClubId = prev.clubId;
              let nextLeagueId = prev.leagueId;
              if (rank <= 2 && curTier < 4) {
                const nextLeague = LEAGUES.find((l) => l.tier === curTier + 1);
                if (nextLeague) {
                  nextLeagueId = nextLeague.id;
                  const promotedClub = CLUBS.find((c) => c.leagueId === nextLeague.id);
                  if (promotedClub) nextClubId = promotedClub.id;
                }
              }

              return {
                ...prev,
                season: prev.season + 1,
                matchday: 1,
                energy: 100,
                clubId: nextClubId,
                leagueId: nextLeagueId,
                standings: createInitialStandings(),
                trophies: Array.from(trophies),
              };
            });
          }}
          forceShowCreator={showCreatorModal}
          onCloseCreator={() => setShowCreatorModal(false)}
          onCreateNewCareer={(
            name: string,
            nationality: string,
            position: PlayerPosition,
            jerseyNumber: number,
            appearance: PlayerAppearance
          ) => {
            const fresh = createDefaultCareer({
              playerName: name,
              nationality,
              position,
              jerseyNumber,
              appearance,
            });
            setCareer(fresh);
            setShowCreatorModal(false);
          }}
        />
      )}

      {(screen === 'match' || screen === 'training') && (
        <MatchHUD
          mode={screen}
          lang={lang}
          onChangeLang={setLang}
          muted={muted}
          onToggleMute={handleToggleMute}
          paused={paused}
          onTogglePause={() => {
            setPaused((p) => {
              const next = !p;
              engineRef.current?.setPaused(next);
              return next;
            });
          }}
          matchState={matchState}
          swipePoints={swipePoints}
          swipeTelemetry={swipeTelemetry}
          shotType={shotType}
          shotChargePower={shotChargePower}
          onSelectShotType={(st) => {
            soundEngine.playClick();
            setShotType(st);
            engineRef.current?.setShotType(st);
          }}
          onBeginChargeShot={() => engineRef.current?.beginChargeShot()}
          onReleaseChargeShot={() => engineRef.current?.releaseChargeShot()}
          skillCooldowns={skillCooldowns}
          feintToast={feintToast}
          onTriggerSkill={(sk) => engineRef.current?.triggerSkillMove(sk)}
          onTouchSteer={(steer) => engineRef.current?.setTouchSteer(steer)}
          onTouchSprint={(sprint) => engineRef.current?.setTouchSprint(sprint)}
          onNextEpisode={handleNextEpisode}
          onRestartMatch={() => {
            setPaused(false);
            engineRef.current?.setPaused(false);
            startMatchFlow(matchState?.isQuickMatch ?? true);
          }}
          onExitMatch={() => {
            setPaused(false);
            engineRef.current?.setPaused(false);
            setMatchState(null);
            setScreen(career ? 'career' : 'title');
            engineRef.current?.startTitleScene();
          }}
          onFinishMatchCollect={handleFinishMatchCollect}
          trainingMode={trainingMode}
          trainingPhase={trainingPhase}
          trainingScore={trainingScore}
          trainingStreak={trainingStreak}
          trainingLastOutcome={trainingOutcome}
          onSwitchTrainingMode={(m) => startTrainingFlow(m)}
          onNextTrainingDrill={() => {
            setTrainingOutcome(null);
            setTrainingPhase(trainingMode);
            if (trainingMode === 'shot') {
              engineRef.current?.startTrainingShot(
                18 + Math.random() * 8,
                (Math.random() - 0.5) * 36,
                Math.random() > 0.2,
                0.62
              );
            } else {
              engineRef.current?.startTrainingDribble(3);
            }
          }}
        />
      )}

      <OfflineIndicator lang={lang} />
    </div>
  );
}
