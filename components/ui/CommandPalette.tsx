'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { nextEnabledNavIndex, useDialogFocus } from './keyboardNav';
import { OverlayPortal } from './overlay';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { safeLinkRel } from './linkAttrs';

export interface CommandItem {
  id: string;
  label: string;
  hint?: string;
  group?: string;
  keywords?: string;
  disabled?: boolean;
  /** Real navigation target (설정으로 이동, 문서 열기): renders a link
      instead of a button, so the item can be middle-clicked and
      link-copied. A disabled link drops its href. Enter still
      navigates even though focus stays in the search input. */
  href?: string;
  /** Link target (e.g. '_blank' for external docs). _blank adds rel="noopener noreferrer". */
  target?: string;
  rel?: string;
  onSelect?: () => void;
}

export interface CommandPaletteProps extends DataAttrs {
  items: CommandItem[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (item: CommandItem) => void;
  placeholder?: string;
  emptyText?: string;
  /** Async command loading: shows the loading row instead of no-results. */
  loading?: boolean;
  /** Loading row text. Defaults to the locale command-loading string. */
  loadingText?: string;
  /** Backdrop click closes. Default true. */
  closeOnBackdrop?: boolean;
  /** Escape closes. Default true. */
  closeOnEscape?: boolean;
  /** Dialog accessible name. Defaults to the locale command-palette string. */
  'aria-label'?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  className?: string;
}

/** Cmd/Ctrl+K command palette: filter, arrow-key navigation, Enter to run, Esc to close. */
export const CommandPalette = React.forwardRef<HTMLDivElement, CommandPaletteProps>(function CommandPalette({
  items,
  open: openProp,
  onOpenChange,
  onSelect,
  placeholder,
  emptyText,
  loading,
  loadingText,
  closeOnBackdrop = true,
  closeOnEscape = true,
  'aria-label': ariaLabel,
  locale,
  className = '',
  ...rest
}, forwardedRef) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const [panelRef, setPanelRef] = useState<HTMLDivElement | null>(null);
  // The panel doubles as the focus-trap node, so the forwarded ref
  // merges into the same node instead of replacing the internal one.
  const setPanelNode = (el: HTMLDivElement | null) => {
    setPanelRef(el);
    if (typeof forwardedRef === 'function') forwardedRef(el);
    else if (forwardedRef) forwardedRef.current = el;
  };
  // Instance-scoped ids: two palettes on one page must not share
  // listbox/option ids, or aria-controls/activedescendant point at the
  // other palette's list.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const listId = `atom-command-palette-list-${uid}`;
  const optionId = (id: string) => `atom-command-${uid}-${id}`;

  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInternalOpen(next);
    onOpenChange?.(next);
    if (!next) { setQuery(''); setActive(0); }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, openProp]);

  const close = useCallback(() => {
    if (openProp === undefined) setInternalOpen(false);
    onOpenChangeRef.current?.(false);
    setQuery(''); setActive(0);
  }, [openProp]);
  // aria-modal dialog: trap Tab inside, close on Escape, restore focus
  // to whatever opened the palette (previously focus fell to <body>).
  useDialogFocus(panelRef, open, close, closeOnEscape);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) =>
      `${i.label} ${i.group ?? ''} ${i.keywords ?? ''}`.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => { setActive(0); }, [query]);

  // The highlighted option must never be a disabled one: Enter on it
  // silently does nothing and screen readers announce a dead option.
  // Fall back to the first enabled item (e.g. first item disabled, or
  // the item list shrank under the previous active index).
  const firstEnabled = filtered.findIndex((i) => !i.disabled);
  const activeIndex = filtered[active] && !filtered[active].disabled ? active : firstEnabled;

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    document.getElementById(optionId(filtered[activeIndex].id))
      ?.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeIndex, filtered]);

  if (!open) return null;

  const run = (item: CommandItem | undefined, viaAnchorClick = false) => {
    if (!item || item.disabled) return;
    item.onSelect?.();
    onSelect?.(item);
    setOpen(false);
    // Enter runs from the search input, so the anchor never receives
    // the click that would follow its href — navigate explicitly.
    // A real anchor click already navigates; do not double it.
    if (item.href && !viaAnchorClick && typeof window !== 'undefined') {
      if (item.target === '_blank') window.open(item.href, '_blank', 'noopener,noreferrer');
      else window.location.assign(item.href);
    }
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && closeOnEscape) { e.preventDefault(); setOpen(false); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      setActive(nextEnabledNavIndex(e.key, activeIndex, filtered.map((i) => !!i.disabled)) ?? activeIndex);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(filtered[activeIndex]);
    }
  };

  let lastGroup: string | undefined;
  return (
    <OverlayPortal>
    <div className="atom-command-palette-backdrop" onClick={closeOnBackdrop ? () => setOpen(false) : undefined}>
      <div
        ref={setPanelNode}
        {...pickDataAttrs(rest)}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel ?? atomLabels(locale).commandPalette}
        data-component="command-palette"
        className={`atom-command-palette ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          className="atom-command-palette-input"
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          enterKeyHint="go"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={activeIndex >= 0 ? optionId(filtered[activeIndex].id) : undefined}
          placeholder={placeholder ?? atomLabels(locale).commandPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onInputKey}
        />
        <ul id={listId} role="listbox" className="atom-command-palette-list" aria-busy={loading || undefined}>
          {loading && <li className="atom-command-palette-loading" role="status">{loadingText ?? atomLabels(locale).commandLoading}</li>}
          {!loading && filtered.length === 0 && <li className="atom-command-palette-empty">{emptyText ?? atomLabels(locale).commandEmpty}</li>}
          {filtered.map((item, i) => {
            const groupHeader = item.group && item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            return (
              <React.Fragment key={item.id}>
                {groupHeader && <li className="atom-command-palette-group" aria-hidden="true">{groupHeader}</li>}
                <li>
                  {item.href !== undefined ? (
                    <a
                      id={optionId(item.id)}
                      role="option"
                      aria-selected={i === activeIndex}
                      aria-disabled={item.disabled || undefined}
                      tabIndex={-1}
                      href={item.disabled ? undefined : item.href}
                      target={item.disabled ? undefined : item.target}
                      rel={item.disabled ? undefined : safeLinkRel(item.target, item.rel)}
                      className={`atom-command-palette-item${i === activeIndex ? ' atom-command-palette-item--active' : ''}`}
                      onMouseEnter={() => { if (!item.disabled) setActive(i); }}
                      onClick={(e) => { if (item.disabled) { e.preventDefault(); return; } run(item, true); }}
                    >
                      <span>{item.label}{item.target === '_blank' && !item.disabled && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}</span>
                      {item.hint && <kbd className="atom-command-palette-hint">{item.hint}</kbd>}
                    </a>
                  ) : (
                    <button
                      type="button"
                      id={optionId(item.id)}
                      role="option"
                      aria-selected={i === activeIndex}
                      tabIndex={-1}
                      disabled={item.disabled}
                      className={`atom-command-palette-item${i === activeIndex ? ' atom-command-palette-item--active' : ''}`}
                      onMouseEnter={() => { if (!item.disabled) setActive(i); }}
                      onClick={() => run(item)}
                    >
                      <span>{item.label}</span>
                      {item.hint && <kbd className="atom-command-palette-hint">{item.hint}</kbd>}
                    </button>
                  )}
                </li>
              </React.Fragment>
            );
          })}
        </ul>
      </div>
    </div>
    </OverlayPortal>
  );
});

CommandPalette.displayName = 'CommandPalette';
