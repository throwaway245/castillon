import React from 'react';
import { Crown, Sparkles, Sun, Shield, Coins } from 'lucide-react';
import { SCHOOLS } from '../game/data';
import type { DraftCard } from '../game/types';
import { CostRow, RuneGemIcon } from './RuneIcon';

interface DraftModalProps {
  night: number;
  cards: DraftCard[];
  onPick: (cardId: string) => void;
  onClose: () => void;
}

const CategoryIcon: React.FC<{ cat: DraftCard['category']; color: string }> = ({
  cat,
  color,
}) => {
  if (cat === 'rune') return <Sparkles size={22} style={{ color }} />;
  if (cat === 'spell') return <Crown size={22} style={{ color }} />;
  if (cat === 'building') return <Shield size={22} style={{ color }} />;
  return <Coins size={22} style={{ color }} />;
};

export const DraftModal: React.FC<DraftModalProps> = ({
  night,
  cards,
  onPick,
  onClose,
}) => {
  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c1424]/65 backdrop-blur-sm p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="max-w-3xl w-full animate-pop-in">
        <div className="text-center mb-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full cast-pill text-amber-300 text-xs font-extrabold tracking-widest uppercase mb-2">
            <Sun size={14} className="text-amber-300" />
            Dawn of Day {night}
          </div>
          <h2 className="font-display font-black text-3xl sm:text-4xl text-amber-100 cast-title-shadow tracking-wide">
            MORNING DRAFT
          </h2>
          <p className="text-sm text-amber-50/80 font-semibold mt-1">
            Choose one royal blessing to strengthen your Wizard or kingdom
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {cards.map((card) => (
            <button
              key={card.id}
              onClick={() => onPick(card.id)}
              className="group relative cast-panel rounded-2xl p-5 text-left flex flex-col justify-between transition duration-150 hover:-translate-y-2 hover:border-amber-300 cursor-pointer"
              style={{
                boxShadow: `0 16px 32px rgba(5,10,20,0.55), inset 0 2px 0 ${card.accent}55`,
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center border"
                    style={{
                      background: `${card.accent}24`,
                      borderColor: `${card.accent}88`,
                    }}
                  >
                    <CategoryIcon cat={card.category} color={card.accent} />
                  </div>
                  <span
                    className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border"
                    style={{
                      color: card.accent,
                      borderColor: `${card.accent}66`,
                      background: `${card.accent}1a`,
                    }}
                  >
                    {card.subtitle}
                  </span>
                </div>

                <h3 className="font-display font-extrabold text-lg text-amber-50 group-hover:text-amber-200 transition leading-tight mb-2">
                  {card.title}
                </h3>
                <p className="text-xs text-slate-200/90 leading-relaxed mb-4">
                  {card.description}
                </p>

                {/* Preview Rune Gems or Resources */}
                {card.runes && (
                  <div className="flex items-center gap-2.5 flex-wrap bg-slate-950/55 px-3 py-2 rounded-xl border border-slate-700/60 mb-3">
                    {SCHOOLS.map((s) => {
                      const amt = card.runes?.[s] ?? 0;
                      if (amt <= 0) return null;
                      return (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 text-xs font-black text-white"
                        >
                          <RuneGemIcon school={s} size={17} />+{amt}
                        </span>
                      );
                    })}
                  </div>
                )}

                {card.resources && (
                  <div className="bg-slate-950/55 px-3 py-2 rounded-xl border border-slate-700/60 mb-3">
                    <CostRow
                      wood={card.resources.wood}
                      stone={card.resources.stone}
                      gold={card.resources.gold}
                    />
                  </div>
                )}
              </div>

              <div className="mt-2 w-full text-center py-2 rounded-xl font-extrabold text-xs uppercase tracking-wider bg-amber-400/15 border border-amber-300/45 text-amber-200 group-hover:bg-amber-400 group-hover:text-slate-950 transition">
                Claim Blessing
              </div>
            </button>
          ))}
        </div>

        <div className="text-center mt-4">
          <button
            onClick={onClose}
            className="text-xs font-bold text-slate-300/80 hover:text-amber-200 underline cursor-pointer"
          >
            Decide later (golden circle remains by Castle gate)
          </button>
        </div>
      </div>
    </div>
  );
};
