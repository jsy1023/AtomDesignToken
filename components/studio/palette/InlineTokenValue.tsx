'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui';
import type { PaletteVariable } from '@/lib/data/studioData';
import { useStudio } from '@/components/studio/context/StudioContext';

/**
 * Inline token value editor: typing commits immediately (undoable,
 * coalesced in the context), while a local draft keeps partial input
 * like `#3b8` or an empty field from snapping back mid-edit. Blur
 * restores the committed value when the draft was left empty.
 */
export function InlineTokenValue({
  token,
  className = '',
  ariaLabel,
}: {
  token: PaletteVariable;
  className?: string;
  ariaLabel?: string;
}) {
  const { handleInlineUpdatePalette } = useStudio();
  const [draft, setDraft] = useState(token.value);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(token.value);
  }, [token.id, token.value]);

  return (
    <Input
      type="text"
      value={draft}
      aria-label={ariaLabel ?? token.id}
      className={`font-mono ${className}`}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onBlur={() => {
        focusedRef.current = false;
        if (!draft.trim()) setDraft(token.value);
      }}
      onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        if (next.trim()) handleInlineUpdatePalette(token.id, { value: next.trim() });
      }}
      onClick={(event) => event.stopPropagation()}
    />
  );
}

/** Inline name/description editor with the same draft behavior. */
export function InlineTokenText({
  token,
  field,
  className = '',
  ariaLabel,
}: {
  token: PaletteVariable;
  field: 'name' | 'description';
  className?: string;
  ariaLabel?: string;
}) {
  const { handleInlineUpdatePalette } = useStudio();
  const committed = field === 'name' ? token.name : token.description || '';
  const [draft, setDraft] = useState(committed);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(committed);
  }, [token.id, committed]);

  return (
    <Input
      type="text"
      value={draft}
      aria-label={ariaLabel ?? field}
      className={className}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onBlur={() => {
        focusedRef.current = false;
        if (field === 'name' && !draft.trim()) setDraft(committed);
      }}
      onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        if (field === 'description' || next.trim()) {
          handleInlineUpdatePalette(token.id, { [field]: next });
        }
      }}
    />
  );
}
