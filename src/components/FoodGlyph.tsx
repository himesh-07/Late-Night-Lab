import React from 'react';
import { DietaryType } from '../types';

interface FoodGlyphProps {
  dietary: DietaryType;
  label?: boolean;
}

export const FoodGlyph: React.FC<FoodGlyphProps> = ({ dietary, label = false }) => {
  const title = dietary === 'veg' ? 'Vegetarian' : 'Non-vegetarian';
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
      }}
      title={title}
      aria-label={title}
    >
      <span className={`food-glyph ${dietary}`} aria-hidden="true">
        <span className="food-glyph-dot" />
      </span>
      {label && (
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 700,
            color: dietary === 'veg' ? 'var(--veg)' : 'var(--nonveg)',
          }}
        >
          {dietary === 'veg' ? 'Veg' : 'Non-veg'}
        </span>
      )}
    </span>
  );
};
