import React from 'react';
import { Clock, MapPin, Moon } from 'lucide-react';
import { DemoClock, HostelBlock } from '../types';
import { DEMO_CLOCK_META, HOSTEL_BLOCKS } from '../data/mockOutlets';

interface TopBarProps {
  clock: DemoClock;
  onClockChange: (next: DemoClock) => void;
  hostelBlock: HostelBlock;
  onBlockChange: (block: HostelBlock) => void;
  onLogoClick: () => void;
}

const CLOCK_OPTIONS: Array<{ id: DemoClock; label: string; title: string; isQuietTest?: boolean }> =
  [
    { id: '11PM', label: '11 PM', title: '11:00 PM — 6 of 6 outlets open' },
    { id: '1:30AM', label: '1:30 AM', title: '1:30 AM — 4 of 6 outlets open (exam rush)' },
    {
      id: '3:30AM',
      label: '3:30 AM',
      title: '3:30 AM — 0 outlets open (empty state test)',
      isQuietTest: true,
    },
  ];

export const TopBar: React.FC<TopBarProps> = ({
  clock,
  onClockChange,
  hostelBlock,
  onBlockChange,
  onLogoClick,
}) => {
  return (
    <header className="topbar">
      <div className="topbar-row">
        <button
          type="button"
          className="brand-group"
          onClick={onLogoClick}
          aria-label="Go to Late Night Lab home"
          style={{ textAlign: 'left' }}
        >
          <div className="brand-mark" aria-hidden="true">
            <Moon size={18} strokeWidth={2.4} />
          </div>
          <div className="brand-text">
            <div className="brand-name-row">
              <span className="brand-name">Late Night Lab</span>
              <span className="demo-chip">Demo data</span>
            </div>
            <div className="brand-sub">Swiggy Food for Thought 2.0 · No login</div>
          </div>
        </button>

        <label className="block-select" title="Select your hostel block for walk times">
          <MapPin size={12} color="#FC5200" aria-hidden="true" />
          <select
            value={hostelBlock}
            onChange={(e) => onBlockChange(e.target.value as HostelBlock)}
            aria-label="Hostel block"
          >
            {HOSTEL_BLOCKS.map((blk) => (
              <option key={blk} value={blk}>
                {blk}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="clock-strip" role="region" aria-label="Demo clock toggle">
        <div className="clock-label">
          <Clock size={12} color="#FC5200" aria-hidden="true" />
          <span>Demo clock · {DEMO_CLOCK_META[clock].shortLabel}</span>
        </div>

        <div className="clock-segment" role="group" aria-label="Switch demo time">
          {CLOCK_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`clock-btn ${clock === opt.id ? 'active' : ''} ${
                opt.isQuietTest ? 'quiet-test' : ''
              }`}
              onClick={() => onClockChange(opt.id)}
              title={opt.title}
              aria-pressed={clock === opt.id}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
};
