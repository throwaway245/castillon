import React from 'react';
import { ArrowRight, Crown, Shield, Sparkles, Sun, Wheat, X } from 'lucide-react';
import { SCHOOLS, SCHOOL_META } from '../game/data';
import type { DraftCard } from '../game/types';
import { CostRow, RuneGlyph } from './RuneIcon';

interface DraftModalProps {
  night: number;
  cards: DraftCard[];
  onPick: (cardId: string) => void;
  onClose: () => void;
}

const CategoryIcon: React.FC<{ cat: DraftCard['category'] }> = ({ cat }) => {
  if (cat === 'rune') return <Sparkles size={24} strokeWidth={1.7} />;
  if (cat === 'spell') return <Crown size={24} strokeWidth={1.7} />;
  if (cat === 'building') return <Shield size={24} strokeWidth={1.7} />;
  return <Wheat size={24} strokeWidth={1.7} />;
};

const CATEGORY_LABEL: Record<DraftCard['category'], string> = {
  rune: 'THE SANCTUM',
  spell: 'THE GRIMOIRE',
  building: 'THE FORGE',
  economy: 'THE HARVEST',
};

export const DraftModal: React.FC<DraftModalProps> = ({
  night,
  cards,
  onPick,
  onClose,
}) => {
  return (
    <div
      className="overlay-screen draft-screen"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="overlay-content wide-overlay">
        <button
          type="button"
          className="help-close"
          aria-label="Decide later"
          title="Decide later (re-open anytime from button or G)"
          onClick={onClose}
        >
          <X size={19} />
        </button>

        <div className="overlay-kicker">
          <Sun size={16} /> DAWN OF DAY {String(night).padStart(2, '0')}
        </div>
        <h2>Your kingdom endures.</h2>
        <p className="overlay-subtitle">
          The night has passed. Choose one royal blessing before the next siege begins.
        </p>

        <div className="draft-options">
          {cards.map((card) => (
            <button
              key={card.id}
              type="button"
              className="draft-card"
              onClick={() => onPick(card.id)}
            >
              <span className="draft-icon">
                <CategoryIcon cat={card.category} />
              </span>

              <small className="draft-cat">
                {card.subtitle || CATEGORY_LABEL[card.category]}
              </small>
              <strong className="draft-title">{card.title}</strong>
              <p className="draft-copy">{card.description}</p>

              {/* Granted runes / resource badges */}
              {(card.runes || card.resources || card.extraVillagers) && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {card.runes &&
                    SCHOOLS.filter((s) => (card.runes?.[s] ?? 0) > 0).map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center gap-1 rounded px-2 py-0.5 border text-[11px] font-semibold"
                        style={{
                          borderColor: `${SCHOOL_META[s].color}66`,
                          background: 'rgba(20, 20, 20, 0.42)',
                          color: SCHOOL_META[s].color,
                        }}
                      >
                        <RuneGlyph school={s} size={12} />+{card.runes?.[s]} {SCHOOL_META[s].name}
                      </span>
                    ))}
                  {card.resources && (
                    <span className="inline-flex items-center rounded px-2 py-0.5 border border-[#8e7f63]/60 bg-[#23211e]/60 text-[11px]">
                      <CostRow cost={card.resources} size={11} />
                    </span>
                  )}
                  {card.extraVillagers && (
                    <span className="inline-flex items-center rounded px-2 py-0.5 border border-[#82b4cf]/50 bg-[#23211e]/60 text-[11px] text-[#a9d1e6]">
                      +{card.extraVillagers} Villagers
                    </span>
                  )}
                </div>
              )}

              <i className="draft-cta">
                CHOOSE BLESSING <ArrowRight size={14} />
              </i>
            </button>
          ))}
        </div>

        <div className="mt-5">
          <button type="button" className="text-cta text-sm" onClick={onClose}>
            Inspect the realm first
          </button>
        </div>
      </div>
    </div>
  );
};
