import { useState } from 'react';
import {
  Award,
  Briefcase,
  ChevronLeft,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Trophy as TrophyIcon,
  User,
  Zap,
} from 'lucide-react';
import {
  calculateOvr,
  generateTransferOffers,
  getClubById,
  getClubName,
  getEffectiveAttributes,
  getFanMultiplier,
  getLeagueById,
  getLeagueName,
  getNextOpponent,
  getUpgradeCost,
  HAIR_COLORS,
  NATIONALITIES,
  SHOP_ITEMS,
  SKIN_TONES,
  SPONSORS,
  TROPHIES,
} from '../data/careerData';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  AttributeKey,
  CareerSave,
  Lang,
  PlayerAppearance,
  PlayerPosition,
  ShopItem,
  Sponsor,
  TransferOffer,
} from '../types/game';
import { ClubCrest } from './ClubCrest';

type HubTab = 'matchday' | 'attributes' | 'transfers' | 'lifestyle' | 'profile';

interface CareerHubProps {
  career: CareerSave;
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  onBackToTitle: () => void;
  onPlayMatch: () => void;
  onRestRecover: () => void;
  onUpgradeAttr: (key: AttributeKey) => void;
  onOpenTraining: () => void;
  onAcceptTransfer: (offer: TransferOffer) => void;
  onSignSponsor: (sponsor: Sponsor) => void;
  onBuyItem: (item: ShopItem) => void;
  onEquipBoots: (itemId: string) => void;
  onAdvanceSeason: () => void;
  onCreateNewCareer: (
    name: string,
    nationality: string,
    position: PlayerPosition,
    jerseyNumber: number,
    appearance: PlayerAppearance
  ) => void;
  forceShowCreator?: boolean;
  onCloseCreator?: () => void;
}

export function CareerHub({
  career,
  lang,
  onChangeLang,
  onBackToTitle,
  onPlayMatch,
  onRestRecover,
  onUpgradeAttr,
  onOpenTraining,
  onAcceptTransfer,
  onSignSponsor,
  onBuyItem,
  onEquipBoots,
  onAdvanceSeason,
  onCreateNewCareer,
  forceShowCreator = false,
  onCloseCreator,
}: CareerHubProps) {
  const t = TRANSLATIONS[lang];
  const [tab, setTab] = useState<HubTab>('matchday');
  const [confirmReset, setConfirmReset] = useState(false);

  // Player creator state
  const [showCreator, setShowCreator] = useState(forceShowCreator);
  const [draftName, setDraftName] = useState(career.playerName);
  const [draftNat, setDraftNat] = useState(career.nationality);
  const [draftPos, setDraftPos] = useState<PlayerPosition>(career.position);
  const [draftNum, setDraftNum] = useState(career.jerseyNumber);
  const [draftHairStyle, setDraftHairStyle] = useState<PlayerAppearance['hairStyle']>(career.appearance.hairStyle);
  const [draftSkin, setDraftSkin] = useState(career.appearance.skinTone);
  const [draftHairColor, setDraftHairColor] = useState(career.appearance.hairColor);

  const playerClub = getClubById(career.clubId);
  const league = getLeagueById(career.leagueId);
  const effAttrs = getEffectiveAttributes(career);
  const ovr = calculateOvr(effAttrs);
  const { opponent, isHome } = getNextOpponent(career);
  const standings = [...(career.standings[career.leagueId] || [])].sort(
    (a, b) => b.points - a.points || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf
  );
  const seasonOver = career.matchday > 14;
  const playerRank = standings.findIndex((r) => r.clubId === career.clubId) + 1;
  const offers = generateTransferOffers(career);
  const fanMult = getFanMultiplier(career);

  if (showCreator || forceShowCreator) {
    return (
      <div className="fixed inset-0 z-30 bg-[#080c14]/95 flex items-start sm:items-center justify-center p-4 pt-safe pb-safe overflow-y-auto">
        <div className="w-full max-w-xl bg-[#101726] border border-white/10 rounded-xl p-5 sm:p-6 md:p-8 my-auto">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-white mb-5 sm:mb-6">
            {t.createPlayerTitle}
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">{t.playerNameLabel}</label>
              <input
                type="text"
                maxLength={22}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-[#090d16] border border-white/15 text-white text-base sm:text-sm focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t.nationalityLabel}</label>
                <select
                  value={draftNat}
                  onChange={(e) => setDraftNat(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-[#090d16] border border-white/15 text-white text-base sm:text-sm focus:outline-none focus:border-emerald-400"
                >
                  {NATIONALITIES.map((n) => (
                    <option key={n.code} value={n.code}>
                      {n.flag} {lang === 'uk' ? n.nameUk : n.nameRu}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t.jerseyNumberLabel}</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={draftNum}
                  onChange={(e) => setDraftNum(Math.max(1, Math.min(99, Number(e.target.value) || 10)))}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-[#090d16] border border-white/15 text-white text-base sm:text-sm font-mono-tabular focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">{t.positionLabel}</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['ST', 'LW', 'CAM'] as PlayerPosition[]).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setDraftPos(pos)}
                    className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      draftPos === pos
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-[#090d16] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {t.positions[pos]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">{t.hairStyleLabel}</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['short', 'fade', 'curly', 'mohawk'] as const).map((hs) => (
                  <button
                    key={hs}
                    type="button"
                    onClick={() => setDraftHairStyle(hs)}
                    className={`min-h-[44px] py-2 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      draftHairStyle === hs
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-[#090d16] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {t.hairStyles[hs]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t.skinToneLabel}</label>
                <div className="flex flex-wrap gap-2.5">
                  {SKIN_TONES.map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => setDraftSkin(tone)}
                      style={{ backgroundColor: tone }}
                      className={`w-10 h-10 rounded-md border-2 cursor-pointer ${
                        draftSkin === tone ? 'border-emerald-400 scale-105' : 'border-white/20'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t.hairColorLabel}</label>
                <div className="flex flex-wrap gap-2.5">
                  {HAIR_COLORS.map((hc) => (
                    <button
                      key={hc}
                      type="button"
                      onClick={() => setDraftHairColor(hc)}
                      style={{ backgroundColor: hc }}
                      className={`w-10 h-10 rounded-md border-2 cursor-pointer ${
                        draftHairColor === hc ? 'border-emerald-400 scale-105' : 'border-white/20'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3 mt-6 sm:mt-7">
            <button
              type="button"
              onClick={() => {
                setShowCreator(false);
                onCloseCreator?.();
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#192338] text-slate-200 text-sm font-semibold hover:bg-[#22304d] cursor-pointer"
            >
              {t.cancelBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                onCreateNewCareer(
                  draftName.trim() || 'Алекс Шторм',
                  draftNat,
                  draftPos,
                  draftNum,
                  {
                    skinTone: draftSkin,
                    hairColor: draftHairColor,
                    hairStyle: draftHairStyle,
                    bootColor: '#10b981',
                  }
                );
                setShowCreator(false);
                onCloseCreator?.();
              }}
              className="min-h-[46px] px-6 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold cursor-pointer"
            >
              {t.startCareerBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-20 bg-[#090d14]/96 flex flex-col overflow-hidden">
      {/* Header Bar */}
      <header className="border-b border-white/10 bg-[#0c121e] px-3.5 sm:px-6 md:px-8 py-3 pt-safe flex flex-col md:flex-row md:items-center md:justify-between gap-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackToTitle}
              aria-label={t.backToMenu}
              className="flex items-center justify-center sm:justify-start gap-1.5 min-w-[40px] min-h-[40px] px-2 sm:px-1 text-sm text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">{t.backToMenu}</span>
            </button>
            <ClubCrest club={playerClub} size={34} />
            <div className="min-w-0">
              <div className="font-display text-base sm:text-lg font-bold text-white leading-tight flex items-center gap-1.5 truncate">
                <span className="truncate">{career.playerName}</span>
                <span className="text-emerald-400 font-mono-tabular text-xs sm:text-sm shrink-0">#{career.jerseyNumber}</span>
              </div>
              <div className="text-[11px] sm:text-xs text-slate-400 flex items-center gap-1.5 truncate">
                <span className="truncate">{getClubName(playerClub, lang)}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{getLeagueName(league, lang)}</span>
              </div>
            </div>
          </div>

          {/* Mobile RU/UA Switcher */}
          <div className="flex md:hidden items-center gap-1 bg-[#141d2e] border border-white/10 rounded-md p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeLang('ru')}
              className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                lang === 'ru' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              RU
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('uk')}
              className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                lang === 'uk' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              UA
            </button>
          </div>
        </div>

        {/* Career Numeric Readouts (4-col compact grid on mobile, inline flex on desktop) */}
        <div className="grid grid-cols-4 md:flex items-center gap-2 sm:gap-5 md:gap-7 text-xs md:text-sm border-t border-white/5 pt-2 md:border-t-0 md:pt-0">
          <div>
            <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">{t.ovrLabel}</div>
            <div className="font-mono-tabular font-bold text-emerald-400 text-sm sm:text-base">{ovr}</div>
          </div>
          <div>
            <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">{t.energyLabel}</div>
            <div className={`font-mono-tabular font-bold text-sm sm:text-base ${career.energy < 25 ? 'text-rose-400' : 'text-sky-300'}`}>
              {career.energy}%
            </div>
          </div>
          <div>
            <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">{t.cashLabel}</div>
            <div className="font-mono-tabular font-bold text-amber-300 text-sm sm:text-base truncate">${career.cash.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">{t.fansLabel}</div>
            <div className="font-mono-tabular font-bold text-white text-sm sm:text-base truncate">{career.fans.toLocaleString()}</div>
          </div>

          <div className="hidden md:flex items-center gap-1 bg-[#141d2e] border border-white/10 rounded-md p-0.5">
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
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className="border-b border-white/10 bg-[#0b101b] px-2 sm:px-4 md:px-8 flex items-center gap-1 overflow-x-auto shrink-0">
        {(
          [
            { id: 'matchday', label: t.tabMatchday, icon: Play },
            { id: 'attributes', label: t.tabAttributes, icon: TrendingUp },
            { id: 'transfers', label: t.tabTransfers, icon: Briefcase },
            { id: 'lifestyle', label: t.tabLifestyle, icon: ShoppingBag },
            { id: 'profile', label: t.tabProfile, icon: User },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-1.5 sm:gap-2 min-h-[44px] px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-emerald-400 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-3.5 sm:p-4 md:p-8 pb-safe">
        <div className="max-w-6xl mx-auto">
          {tab === 'matchday' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Next Match / Season Card */}
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-[#101726] border border-white/10 rounded-xl p-6">
                  <div className="text-xs text-slate-400 mb-3 flex items-center justify-between">
                    <span>
                      {t.seasonLabel} {career.season} · {t.matchdayLabel} {Math.min(14, career.matchday)}/14
                    </span>
                    <span className="text-emerald-400 font-semibold">{getLeagueName(league, lang)}</span>
                  </div>

                  {seasonOver ? (
                    <div className="py-4 text-center space-y-4">
                      <TrophyIcon className="w-12 h-12 text-amber-400 mx-auto" />
                      <h3 className="font-display text-2xl font-bold text-white">{t.seasonFinishedTitle}</h3>
                      {playerRank === 1 && (
                        <div className="text-emerald-400 font-bold text-lg">{t.championBanner}</div>
                      )}
                      {playerRank <= 2 && league.tier < 4 && (
                        <div className="text-sky-400 font-semibold">{t.promotedBanner}</div>
                      )}
                      <button
                        type="button"
                        onClick={onAdvanceSeason}
                        className="w-full py-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
                      >
                        {t.startNextSeason}
                      </button>
                    </div>
                  ) : (
                    <>
                      <h3 className="text-sm font-semibold text-slate-300 mb-4">{t.nextOpponent}</h3>

                      <div className="flex items-center justify-between gap-3 py-4 px-3 bg-[#0a0f1a] rounded-lg border border-white/5 mb-5">
                        <div className="flex flex-col items-center text-center flex-1">
                          <ClubCrest club={isHome ? playerClub : opponent} size={52} />
                          <div className="mt-2 text-sm font-bold text-white line-clamp-1">
                            {getClubName(isHome ? playerClub : opponent, lang)}
                          </div>
                          <div className="text-[11px] text-slate-400">{t.homeLabel}</div>
                        </div>

                        <div className="font-display text-2xl font-bold text-slate-500 px-2">VS</div>

                        <div className="flex flex-col items-center text-center flex-1">
                          <ClubCrest club={isHome ? opponent : playerClub} size={52} />
                          <div className="mt-2 text-sm font-bold text-white line-clamp-1">
                            {getClubName(isHome ? opponent : playerClub, lang)}
                          </div>
                          <div className="text-[11px] text-slate-400">{t.awayLabel}</div>
                        </div>
                      </div>

                      {career.energy < 20 && (
                        <div className="mb-4 text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-lg p-3">
                          {t.lowEnergyWarning}
                        </div>
                      )}

                      <div className="flex flex-col gap-2.5">
                        <button
                          type="button"
                          onClick={onPlayMatch}
                          disabled={career.energy < 15}
                          className="w-full py-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>{t.playNextMatch}</span>
                        </button>

                        <button
                          type="button"
                          onClick={onRestRecover}
                          disabled={career.energy >= 100}
                          className="w-full py-2.5 rounded-lg bg-[#162033] hover:bg-[#1d2b44] disabled:opacity-45 text-sky-300 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Zap className="w-4 h-4" />
                          <span>{t.restRecover}</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Quick 3D Drill button */}
                <button
                  type="button"
                  onClick={onOpenTraining}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#101726] hover:bg-[#162033] border border-white/10 text-amber-300 font-semibold text-sm flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span>{t.trainDrillBtn}</span>
                  <Sparkles className="w-4 h-4" />
                </button>
              </div>

              {/* Right: League Table */}
              <div className="lg:col-span-7 bg-[#101726] border border-white/10 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-xl font-bold text-white">{t.leagueTable}</h3>
                  <span className="text-xs text-slate-400">{getLeagueName(league, lang)}</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-xs text-slate-400 text-left">
                        <th className="py-2 pr-2 font-medium">{t.posCol}</th>
                        <th className="py-2 font-medium">{t.clubCol}</th>
                        <th className="py-2 px-2 text-right font-medium">{t.playedCol}</th>
                        <th className="py-2 px-2 text-right font-medium">{t.gdCol}</th>
                        <th className="py-2 pl-2 text-right font-medium">{t.ptsCol}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {standings.map((row, idx) => {
                        const c = getClubById(row.clubId);
                        const isMe = c.id === career.clubId;
                        const gd = row.gf - row.ga;
                        return (
                          <tr
                            key={row.clubId}
                            className={`border-b border-white/5 ${
                              isMe ? 'bg-emerald-500/12 text-white font-semibold' : 'text-slate-300'
                            }`}
                          >
                            <td className="py-2.5 pr-2 font-mono-tabular">
                              <span className={idx < 2 ? 'text-emerald-400 font-bold' : ''}>{idx + 1}</span>
                            </td>
                            <td className="py-2.5">
                              <div className="flex items-center gap-2.5">
                                <ClubCrest club={c} size={24} />
                                <span className="truncate max-w-[180px] sm:max-w-none">{getClubName(c, lang)}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono-tabular">{row.played}</td>
                            <td className="py-2.5 px-2 text-right font-mono-tabular">
                              {gd > 0 ? `+${gd}` : gd}
                            </td>
                            <td className="py-2.5 pl-2 text-right font-mono-tabular font-bold text-white">
                              {row.points}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'attributes' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(Object.keys(career.attributes) as AttributeKey[]).map((key) => {
                const baseVal = career.attributes[key];
                const effVal = effAttrs[key];
                const bonus = effVal - baseVal;
                const cost = getUpgradeCost(baseVal);
                const maxed = baseVal >= 99;
                const canAfford = career.cash >= cost && !maxed;

                return (
                  <div key={key} className="bg-[#101726] border border-white/10 rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-baseline justify-between mb-1.5">
                        <h4 className="font-semibold text-white text-base">{t.attributes[key]}</h4>
                        <div className="font-mono-tabular text-xl font-bold text-emerald-400">
                          {baseVal}
                          {bonus > 0 && <span className="text-xs text-amber-300 ml-1">+{bonus}</span>}
                        </div>
                      </div>
                      <p className="text-xs text-slate-400 mb-4 leading-relaxed">{t.attributeDescs[key]}</p>
                      <div className="w-full h-2 rounded-full bg-[#090d14] overflow-hidden mb-4">
                        <div
                          className="h-full bg-emerald-500 transition-all"
                          style={{ width: `${effVal}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUpgradeAttr(key)}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#182236] hover:bg-emerald-500 hover:text-slate-950 disabled:opacity-40 disabled:hover:bg-[#182236] disabled:hover:text-slate-300 text-slate-100 text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <span>{maxed ? t.maxedLabel : t.upgradeBtn}</span>
                      {!maxed && <span className="font-mono-tabular text-amber-300">${cost.toLocaleString()}</span>}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'transfers' && (
            <div className="space-y-6">
              <div className="bg-[#101726] border border-white/10 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <ClubCrest club={playerClub} size={52} />
                  <div>
                    <div className="text-xs text-slate-400">{getLeagueName(league, lang)}</div>
                    <div className="font-display text-2xl font-bold text-white">{getClubName(playerClub, lang)}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-6 text-sm">
                  <div>
                    <div className="text-xs text-slate-400">{t.wageLabel}</div>
                    <div className="font-mono-tabular font-bold text-emerald-400">${playerClub.wagePerMatch}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">{t.winBonusLabel}</div>
                    <div className="font-mono-tabular font-bold text-amber-300">${playerClub.winBonus}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">{t.contractMatchesLeft}</div>
                    <div className="font-mono-tabular font-bold text-white">{career.contractRemaining}</div>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-400">{t.transferRequirementsHint}</p>

              {offers.length === 0 ? (
                <div className="bg-[#101726] border border-white/10 rounded-xl p-8 text-center text-slate-400 text-sm">
                  {t.noOffersYet}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {offers.map((offer) => {
                    const targetClub = getClubById(offer.clubId);
                    const targetLeague = getLeagueById(targetClub.leagueId);
                    return (
                      <div
                        key={offer.id}
                        className="bg-[#101726] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5">
                          <ClubCrest club={targetClub} size={46} />
                          <div>
                            <div className="font-display text-lg font-bold text-white">
                              {getClubName(targetClub, lang)}
                            </div>
                            <div className="text-xs text-slate-400">
                              {getLeagueName(targetLeague, lang)} · OVR {targetClub.rating}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs bg-[#0a0f1a] p-3 rounded-lg">
                          <div>
                            <div className="text-slate-400">{t.wageLabel}</div>
                            <div className="font-mono-tabular font-bold text-emerald-400">${offer.wagePerMatch}</div>
                          </div>
                          <div>
                            <div className="text-slate-400">{t.signingBonusLabel}</div>
                            <div className="font-mono-tabular font-bold text-amber-300">+${offer.signingBonus}</div>
                          </div>
                          <div>
                            <div className="text-slate-400">{t.contractMatchesLeft}</div>
                            <div className="font-mono-tabular font-bold text-white">{offer.contractMatches}</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onAcceptTransfer(offer)}
                          className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer transition-colors"
                        >
                          {t.acceptOffer}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'lifestyle' && (
            <div className="space-y-8">
              <section>
                <h3 className="font-display text-xl font-bold text-white mb-4">{t.sponsorsTitle}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {SPONSORS.map((sp) => {
                    const unlocked = career.fans >= sp.minFans;
                    const active = career.activeSponsorId === sp.id;
                    return (
                      <div
                        key={sp.id}
                        className={`bg-[#101726] border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                          active ? 'border-emerald-500/60' : 'border-white/10'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-display text-lg font-bold" style={{ color: sp.color }}>
                              {sp.name}
                            </span>
                            <span className="font-mono-tabular text-xs text-slate-300">
                              +${sp.cashPerMatch} {t.perMatch} · +${sp.goalBonus} {t.perGoal}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400">{lang === 'uk' ? sp.descUk : sp.descRu}</p>
                        </div>

                        <button
                          type="button"
                          disabled={!unlocked || active}
                          onClick={() => onSignSponsor(sp)}
                          className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : unlocked
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold'
                              : 'bg-[#0b101b] text-slate-500'
                          }`}
                        >
                          {active
                            ? t.activeSponsor
                            : unlocked
                            ? t.signSponsor
                            : `${t.lockedFans}: ${sp.minFans.toLocaleString()}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-xl font-bold text-white">{t.shopTitle}</h3>
                  <span className="text-xs text-emerald-400 font-mono-tabular">
                    {t.fansLabel} ×{fanMult.toFixed(2)}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {SHOP_ITEMS.map((item) => {
                    const owned = item.category !== 'energy' && career.ownedItemIds.includes(item.id);
                    const equipped = career.equippedBootsId === item.id;
                    const canAfford = career.cash >= item.price;

                    return (
                      <div key={item.id} className="bg-[#101726] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <h4 className="font-semibold text-white text-sm">
                              {lang === 'uk' ? item.nameUk : item.nameRu}
                            </h4>
                            <span className="font-mono-tabular text-sm font-bold text-amber-300">
                              ${item.price.toLocaleString()}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {lang === 'uk' ? item.descUk : item.descRu}
                          </p>
                        </div>

                        {owned ? (
                          item.category === 'boots' ? (
                            <button
                              type="button"
                              disabled={equipped}
                              onClick={() => onEquipBoots(item.id)}
                              className={`w-full py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                                equipped
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-[#1a253b] hover:bg-emerald-500 hover:text-slate-950 text-white'
                              }`}
                            >
                              {equipped ? t.equippedBtn : t.equipBtn}
                            </button>
                          ) : (
                            <div className="w-full py-2.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-center text-sm font-semibold">
                              {t.ownedLabel}
                            </div>
                          )
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyItem(item)}
                            className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-[#141c2c] disabled:text-slate-500 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
                          >
                            {t.buyBtn}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {tab === 'profile' && (
            <div className="space-y-8">
              <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: t.matchesPlayed, val: career.stats.matchesPlayed },
                  { label: t.goalsScored, val: career.stats.goals },
                  { label: t.feintsCompleted, val: career.stats.feintsLanded },
                  { label: t.dribblesCompleted, val: career.stats.dribblesCompleted },
                  { label: t.freeKicksScored, val: career.stats.freeKicksScored },
                  { label: t.bestRating, val: career.stats.bestRating.toFixed(1) },
                ].map((s) => (
                  <div key={s.label} className="bg-[#101726] border border-white/10 rounded-xl p-4">
                    <div className="text-xs text-slate-400 mb-1">{s.label}</div>
                    <div className="font-mono-tabular text-2xl font-bold text-white">{s.val}</div>
                  </div>
                ))}
              </section>

              <section>
                <h3 className="font-display text-xl font-bold text-white mb-4">{t.trophiesTitle}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {TROPHIES.map((tr) => {
                    const unlocked = career.trophies.includes(tr.id);
                    return (
                      <div
                        key={tr.id}
                        className={`border rounded-xl p-4 flex items-start gap-3 ${
                          unlocked ? 'bg-[#121d2d] border-amber-400/50' : 'bg-[#0c121d] border-white/5 opacity-55'
                        }`}
                      >
                        <Award className={`w-6 h-6 shrink-0 mt-0.5 ${unlocked ? 'text-amber-400' : 'text-slate-600'}`} />
                        <div>
                          <div className="font-semibold text-sm text-white">
                            {lang === 'uk' ? tr.titleUk : tr.titleRu}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {lang === 'uk' ? tr.descUk : tr.descRu}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {career.recentMatches.length > 0 && (
                <section>
                  <h3 className="font-display text-xl font-bold text-white mb-4">{t.recentMatchesTitle}</h3>
                  <div className="bg-[#101726] border border-white/10 rounded-xl divide-y divide-white/5">
                    {career.recentMatches.slice(0, 6).map((m) => {
                      const opp = getClubById(m.opponentId);
                      return (
                        <div key={m.id} className="px-5 py-3 flex items-center justify-between text-sm">
                          <div className="flex items-center gap-3">
                            <span className="font-mono-tabular text-xs text-slate-400">
                              S{m.season}·T{m.matchday}
                            </span>
                            <ClubCrest club={opp} size={24} />
                            <span className="text-white font-medium">{getClubName(opp, lang)}</span>
                          </div>
                          <div className="flex items-center gap-5 font-mono-tabular">
                            <span className="font-bold text-white">
                              {m.homeScore} : {m.awayScore}
                            </span>
                            <span className="text-emerald-400 text-xs">{m.playerGoals}G</span>
                            <span className="text-amber-300 font-bold">{m.rating.toFixed(1)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              <div className="pt-4 border-t border-white/10 flex justify-end">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex items-center gap-2 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.resetCareer}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-300">{t.confirmReset}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        setShowCreator(true);
                      }}
                      className="px-3 py-1.5 rounded bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      {t.newCareer}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1.5 rounded bg-slate-800 text-slate-300 text-xs cursor-pointer"
                    >
                      {t.cancelBtn}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
