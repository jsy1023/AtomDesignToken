'use client';
import React, { useEffect, useId, useRef, useState } from 'react';
import { nextEnabledNavIndex, typeaheadIndex, typeaheadQuery, type TypeaheadState } from './keyboardNav';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { safeLinkRel } from './linkAttrs';
export interface DropdownMenuItem { id: string; label: string; disabled?: boolean; variant?: 'default' | 'danger'; separatorBefore?: boolean; /** Real navigation target (account menus: 프로필/설정): renders a link instead of a button, so the item can be middle-clicked, link-copied, and crawled. A disabled link drops its href and leaves the tab order. */ href?: string; /** Link target (e.g. '_blank' for external docs). _blank adds rel="noopener noreferrer". */ target?: string; rel?: string; }
export interface DropdownMenuProps extends DataAttrs { trigger: React.ReactNode; items: DropdownMenuItem[]; onSelect?: (id: string) => void; /** Controlled open state. Omit for uncontrolled use (see defaultOpen). */ open?: boolean; /** Open on first render when uncontrolled. */ defaultOpen?: boolean; /** Called whenever the menu opens or closes. */ onOpenChange?: (open: boolean) => void; /** Message row shown when items is empty. Defaults to the locale menu-empty string. */ emptyText?: string; /** Items are being fetched: trigger/menu are aria-busy and the open menu shows a loading row instead of the empty message. */ loading?: boolean; /** Menu row shown while loading. Defaults to the locale string. */ loadingText?: string; /** Accessible name for the menu (role=menu). */ 'aria-label'?: string; /** Internal strings language. Default 'ko'. */ locale?: AtomLocale; className?: string; }
export const DropdownMenu = React.forwardRef<HTMLDivElement, DropdownMenuProps>(function DropdownMenu({ trigger, items, onSelect, open: controlledOpen, defaultOpen = false, onOpenChange, emptyText, loading, loadingText, 'aria-label': ariaLabel, locale, className = '', ...rest }, forwardedRef) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    if (next !== open) onOpenChange?.(next);
  };
  const ref = useRef<HTMLDivElement>(null);
  // The root div doubles as the outside-click boundary, so the forwarded
  // ref merges into the same node instead of replacing the internal one.
  const setRootRef = (el: HTMLDivElement | null) => {
    ref.current = el;
    if (typeof forwardedRef === 'function') forwardedRef(el);
    else if (forwardedRef) forwardedRef.current = el;
  };
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const typeaheadRef = useRef<TypeaheadState | null>(null);
  const menuId = useId();
  const disabledFlags = items.map((item) => !!item.disabled);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open, controlledOpen, onOpenChange]);
  const focusItem = (index: number | null) => { if (index !== null) itemRefs.current[index]?.focus(); };
  const closeAndRefocus = () => { setOpen(false); triggerRef.current?.focus(); };
  // Menu keyboard pattern: arrows/Home/End move between enabled items,
  // Escape closes and returns focus to the trigger, Tab closes the menu.
  const onMenuKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Escape') { e.preventDefault(); closeAndRefocus(); return; }
    if (e.key === 'Tab') { setOpen(false); return; }
    // Typeahead: typing an item's first letter(s) jumps to it (APG menu),
    // so long menus do not need arrowing through every entry.
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const hit = typeaheadQuery(typeaheadRef.current, e.key, Date.now());
      if (hit) {
        typeaheadRef.current = hit.state;
        const target = typeaheadIndex(items.map((i) => i.label), disabledFlags, index, hit.query);
        if (target !== null) { e.preventDefault(); focusItem(target); }
        return;
      }
    }
    const next = nextEnabledNavIndex(e.key, index, disabledFlags);
    if (next !== null) { e.preventDefault(); focusItem(next); }
  };
  const onTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    // Click-opened menus keep focus on the trigger; typeahead works there too.
    if (open && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const hit = typeaheadQuery(typeaheadRef.current, e.key, Date.now());
      if (hit) {
        typeaheadRef.current = hit.state;
        const target = typeaheadIndex(items.map((i) => i.label), disabledFlags, -1, hit.query);
        if (target !== null) { e.preventDefault(); focusItem(target); }
        return;
      }
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      const target = nextEnabledNavIndex(e.key, -1, disabledFlags);
      // Items mount on open; focus after the menu renders.
      requestAnimationFrame(() => focusItem(target));
    }
  };
  return (
    <div ref={setRootRef} className={`atom-dropdown ${className}`} {...pickDataAttrs(rest)}>
      <button ref={triggerRef} type="button" className="atom-dropdown-trigger" aria-haspopup="menu" aria-expanded={open} aria-busy={loading || undefined}
        aria-controls={menuId}
        onClick={() => setOpen(!open)} onKeyDown={onTriggerKeyDown}>{trigger}</button>
      {open && (
        <ul id={menuId} className="atom-dropdown-menu" role="menu" aria-label={ariaLabel} aria-busy={loading || undefined}>
          {loading && items.length === 0 && (
            <li className="atom-dropdown-loading" role="presentation" aria-disabled="true">{loadingText ?? atomLabels(locale).optionsLoading}</li>
          )}
          {!loading && items.length === 0 && (
            <li className="atom-dropdown-empty" role="presentation" aria-disabled="true">{emptyText ?? atomLabels(locale).menuEmpty}</li>
          )}
          {items.map((item, index) => {
            const itemClassName = `atom-dropdown-item${item.variant === 'danger' ? ' atom-dropdown-item-danger' : ''}`;
            const onItemKeyDown = (e: React.KeyboardEvent) => {
              // Anchors do not activate on Space like buttons do; the
              // menu pattern expects Space to choose the item.
              if (item.href !== undefined && !item.disabled && e.key === ' ') {
                e.preventDefault();
                (e.currentTarget as HTMLElement).click();
                return;
              }
              onMenuKeyDown(e, index);
            };
            return (
            <li key={item.id}>
              {item.separatorBefore && <div className="atom-dropdown-separator" role="separator" />}
              {item.href !== undefined ? (
                <a ref={(el) => { itemRefs.current[index] = el; }} role="menuitem" tabIndex={-1}
                  href={item.disabled ? undefined : item.href}
                  target={item.disabled ? undefined : item.target}
                  rel={item.disabled ? undefined : safeLinkRel(item.target, item.rel)}
                  aria-disabled={item.disabled || undefined}
                  className={itemClassName}
                  onKeyDown={onItemKeyDown}
                  onClick={(e) => {
                    if (item.disabled) { e.preventDefault(); return; }
                    onSelect?.(item.id);
                    // Same-tab navigation unloads the page; closing and
                    // refocusing only matters for _blank / SPA routers
                    // that intercept the click.
                    setOpen(false);
                    if (item.target === '_blank') triggerRef.current?.focus();
                  }}>{item.label}{item.target === '_blank' && !item.disabled && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}</a>
              ) : (
                <button ref={(el) => { itemRefs.current[index] = el; }} type="button" role="menuitem" disabled={item.disabled} tabIndex={-1}
                  className={itemClassName}
                  onKeyDown={onItemKeyDown}
                  onClick={() => { onSelect?.(item.id); closeAndRefocus(); }}>{item.label}</button>
              )}
            </li>
            );
          })}
        </ul>
      )}
    </div>
  );
});
DropdownMenu.displayName = 'DropdownMenu';
