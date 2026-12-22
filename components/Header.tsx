'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Link } from '@/i18n/routing';
import { usePathname, useRouter } from '@/i18n/routing';
import {
  Star,
  Sun,
  Moon,
  Search,
  ChevronDown,
} from 'lucide-react';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { NAVIGATION_DEPTH, DOCS_EXTRA_LINKS, NavGroup } from '@/lib/data/navigation';
import { useI18n, LOCALES } from '@/lib/i18n';
import { useIsLocalHost } from '@/lib/hooks/useIsLocalHost';
import { buildSiteSearchEntries } from '@/lib/data/siteSearch';
import {
  Button,
  Navbar,
  NavbarBrand,
  NavbarNav,
  NavbarActions,
  NavbarToggle,
  NavbarMobileMenu,
  Nav,
  NavItem,
  NavLink,
  NavDropdown,
  NavDropdownItem,
  CommandPalette,
} from '@/components/ui';

interface HeaderProps {
  brandColor?: string;
  rightExtra?: React.ReactNode;
}

export function Header({ brandColor, rightExtra }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, brandConfig, colorMode, toggleColorMode } = useThemeEditor();
  const brandName = brandConfig?.name || 'AtomSystem';
  const customLogoUrl = brandConfig?.logoUrl;
  const { locale, setLocale, t, dictionary } = useI18n();
    const visibleNavGroups = NAVIGATION_DEPTH;
  const activeBrandColor = brandColor || theme?.color?.primary || 'var(--accent-primary)';
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [starCount, setStarCount] = useState<number | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Cmd+K integrated search over docs, components, tokens, blocks,
  // recipes and themes — dogfooding the registered CommandPalette.
  const searchItems = useMemo(
    () =>
      buildSiteSearchEntries({
        docs: t('nav.docs', 'Docs'),
        components: t('nav.components', 'Components'),
        tokens: t('nav.tokens', 'Tokens'),
        blocks: t('nav.blocks', 'Blocks'),
        recipes: t('nav.recipes', 'Recipes'),
        themes: t('nav.themes', 'Themes'),
      }).map((entry) => ({
        id: entry.id,
        label: entry.label,
        group: entry.group,
        keywords: entry.keywords,
        hint: entry.href,
        onSelect: () => router.push(entry.href),
      })),
    // t identity is stable per locale; rebuild labels when locale changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, router],
  );

  // Fetch GitHub Star Count safely
  useEffect(() => {
    fetch('https://api.github.com/repos/jsy1023/AtomDesignToken')
      .then(async (res) => {
        if (!res.ok) return null;
        const text = await res.text();
        if (!text || !text.trim()) return null;
        try {
          return JSON.parse(text);
        } catch {
          return null;
        }
      })
      .then((data) => {
        if (data && typeof data.stargazers_count === 'number') {
          setStarCount(data.stargazers_count);
        }
      })
      .catch(() => {
        // Fallback gracefully
      });
  }, []);

  const getNavLabel = (groupId: string, fallback: string) => {
    switch (groupId) {
      case 'docs':
        return t('nav.docs', fallback);
      case 'components':
        return t('nav.components', fallback);
      case 'blocks':
        return t('nav.blocks', fallback);
      case 'tokens':
        return t('nav.tokens', fallback);
      case 'patterns':
        return t('nav.patterns', fallback);
      case 'studio':
        return t('nav.studio', fallback);
      case 'themes':
        return t('nav.themes', fallback);
      case 'recipes':
        return t('nav.recipes', fallback);
      default:
        return fallback;
    }
  };

  const getSubNavTitle = (href: string, fallback: string) => {
    switch (href) {
      case '/principles':
        return t('nav.principles', fallback);
      case '/tokens':
        return t('nav.tokens', fallback);
      case '/motion':
        return t('nav.motion', fallback);
      case '/layout':
        return t('nav.layout', fallback);
      case '/components':
      case '/components/button':
        return t('nav.components', fallback);
      case '/icons':
        return t('nav.icons', fallback);
      case '/blocks':
        return t('nav.blocks', fallback);
      case '/patterns':
        return t('nav.patterns', fallback);
      case '/dependencies':
        return t('nav.dependencies', fallback);
      case '/guide':
        return t('nav.guide', fallback);
      case '/studio':
        return t('nav.studio', fallback);
      case '/themes':
        return t('nav.themes', fallback);
      case '/recipes':
        return t('nav.recipes', fallback);
      default:
        return fallback;
    }
  };

  const getSubNavDescription = (href: string, fallback: string) => {
    return dictionary?.nav?.subDescriptions?.[href] || fallback;
  };

  // Close mobile menu on route change / Escape
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsLangOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMobileMenuOpen]);

  const isGroupActive = (group: NavGroup) => {
    return group.items.some((item) => pathname?.startsWith(item.href));
  };

  return (
    <>
    <Navbar
      sticky
      bordered
      innerClassName="h-12"
      mobileMenu={
        <NavbarMobileMenu id="mobile-menu" isOpen={isMobileMenuOpen} className="px-6 py-4 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 gap-1">
            {visibleNavGroups.map((group) => {
              const sub = group.items[0];
              const isActive = pathname?.startsWith(sub.href);
              return (
                <Link
                  key={group.id}
                  href={sub.href}
                  className={`py-2 px-2.5 rounded-md text-sm transition-colors flex items-center justify-between ${
                    isActive
                      ? 'font-bold text-(--text-primary) bg-(--bg-secondary)'
                      : 'text-(--text-secondary) hover:text-(--text-primary)'
                  }`}
                >
                  <span className="font-medium">{getNavLabel(group.id, group.label)}</span>
                  <span className="text-xs text-(--text-muted) truncate ml-2 max-w-[55%]">
                    {getSubNavDescription(sub.href, sub.description)}
                  </span>
                </Link>
              );
            })}
          </div>
          <div className="flex items-center gap-1 pt-3 border-t border-(--border-subtle) sm:hidden">
            {LOCALES.map((l) => (
              <Button
                key={l.code}
                type="button"
                variant={locale === l.code ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setLocale(l.code)}
                className="px-2.5 py-1 text-xs font-mono"
                title={l.label}
              >
                {l.shortLabel}
              </Button>
            ))}
          </div>
          <div className="space-y-1.5 pt-3 border-t border-(--border-subtle)">
            <div className="text-xs font-mono text-(--text-muted) uppercase font-semibold">
              {t('common.foundationsSpecs', 'Foundations & Specs')}
            </div>
            <div className="grid grid-cols-1 gap-1 pl-2 border-l border-(--border-subtle)">
              {DOCS_EXTRA_LINKS.map((sub) => {
                const isActive = pathname?.startsWith(sub.href);
                return (
                  <Link
                    key={sub.href}
                    href={sub.href}
                    className={`py-1.5 px-2.5 rounded-md text-xs transition-colors ${
                      isActive
                        ? 'font-bold text-(--text-primary) bg-(--bg-secondary)'
                        : 'text-(--text-secondary) hover:text-(--text-primary)'
                    }`}
                  >
                    <span className="font-medium">{getSubNavTitle(sub.href, sub.title)}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </NavbarMobileMenu>
      }
    >
      {/* Left: Brand Logo & 2-Depth Navigation */}
      <div className="flex items-center gap-2">
        <NavbarBrand>
          <Link href="/" className="flex items-center gap-2 group shrink-0 no-underline">
            {customLogoUrl ? (
              <img
                src={customLogoUrl}
                alt={brandName}
                style={{ height: `${brandConfig?.logoHeight || 22}px` }}
                className="w-auto max-w-[140px] object-contain rounded-(--radius-sm)"
              />
            ) : (
              <span
                className="w-3.5 h-3.5 rounded-(--radius-sm) flex items-center justify-center shrink-0"
                style={{ backgroundColor: activeBrandColor }}
              />
            )}
            <span className="font-semibold text-sm tracking-tight text-(--text-primary)">
              {brandName}
            </span>
          </Link>
        </NavbarBrand>

        {/* Desktop 2-Depth Navigation using Nav */}
        <NavbarNav>
          <Nav variant="default" size="sm">
            {visibleNavGroups.map((group) => {
              const active = isGroupActive(group);
              const hasMultipleItems = group.items.length > 1;

              if (!hasMultipleItems) {
                // Direct link (e.g. Studio)
                const singleItem = group.items[0];
                const isSingleActive = pathname?.startsWith(singleItem.href);
                return (
                  <NavItem key={group.id} active={isSingleActive}>
                    <Link href={singleItem.href} className="no-underline">
                      <NavLink
                        as="span"
                        active={isSingleActive}
                        badge={
                          singleItem.badge ? (
                            <span className="hidden xl:inline-block text-xs px-1.5 py-0.5 rounded font-mono bg-(--bg-secondary) text-(--text-primary) font-medium border border-(--border-subtle)">
                              {singleItem.badge}
                            </span>
                          ) : undefined
                        }
                      >
                        {getNavLabel(group.id, group.label)}
                      </NavLink>
                    </Link>
                  </NavItem>
                );
              }

              return (
                <NavItem key={group.id} active={active}>
                  <NavDropdown
                    label={getNavLabel(group.id, group.label)}
                    active={active}
                  >
                    <div className="px-2.5 py-1 text-xs font-mono text-(--text-secondary) uppercase tracking-wider">
                      {group.englishLabel}
                    </div>
                    {group.items.map((sub) => {
                      const isSubActive = pathname?.startsWith(sub.href);
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          className="no-underline block"
                        >
                          <NavDropdownItem
                            as="div"
                            title={getSubNavTitle(sub.href, sub.title)}
                            description={getSubNavDescription(sub.href, sub.description)}
                            active={isSubActive}
                          />
                        </Link>
                      );
                    })}
                  </NavDropdown>
                </NavItem>
              );
            })}
          </Nav>
        </NavbarNav>
      </div>

      {/* Right: Actions */}
      <NavbarActions>
        {rightExtra}

        {/* Cmd+K integrated search */}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          data-testid="site-search-open"
          onClick={() => setIsSearchOpen(true)}
          aria-label={t('common.openSiteSearch', 'Open site search (Cmd+K)')}
          title={t('common.openSiteSearch', 'Open site search (Cmd+K)')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 h-auto text-sm text-(--text-secondary) hover:text-(--text-primary)"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="hidden xl:inline font-mono text-xs">⌘K</span>
        </Button>

        {/* Language: compact KO \u25be dropdown (locators kept for e2e) */}
        <div data-testid="language-switcher" className="relative hidden sm:block">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-haspopup="menu"
            aria-expanded={isLangOpen}
            aria-label={t('common.language', 'Language')}
            onClick={() => setIsLangOpen((open) => !open)}
            onKeyDown={(e) => { if (e.key === 'Escape') setIsLangOpen(false); }}
            className="flex items-center gap-1 px-2 py-1.5 h-auto text-xs font-mono text-(--text-secondary) hover:text-(--text-primary)"
          >
            <span>{LOCALES.find((l) => l.code === locale)?.shortLabel || locale.toUpperCase()}</span>
            <ChevronDown className="w-3 h-3" aria-hidden="true" />
          </Button>
          {isLangOpen && (
            <div role="menu" className="absolute right-0 top-full mt-1 z-50 min-w-28 border border-(--border-subtle) bg-(--bg-primary) py-1">
              {LOCALES.map((l) => (
                <Button
                  key={l.code}
                  type="button"
                  variant="ghost"
                  size="sm"
                  role="menuitemradio"
                  aria-checked={locale === l.code}
                  data-testid={`lang-btn-${l.code}`}
                  onClick={() => { setIsLangOpen(false); setLocale(l.code); }}
                  className={`flex w-full items-center justify-between px-3 py-1.5 h-auto rounded-none text-xs font-mono ${
                    locale === l.code
                      ? 'font-bold text-(--text-primary) bg-(--bg-secondary)'
                      : 'text-(--text-muted) hover:text-(--text-primary)'
                  }`}
                  title={l.label}
                >
                  <span>{l.shortLabel}</span>
                  <span className="text-(--text-muted)">{l.label}</span>
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Dark / Light Mode Toggle */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          isIconOnly
          onClick={toggleColorMode}
          aria-label={t('common.toggleColorMode', 'Toggle color mode')}
          title={colorMode === 'dark' ? t('common.switchToLight', 'Switch to Light Mode') : t('common.switchToDark', 'Switch to Dark Mode')}
          className="h-7 w-7 p-0 text-(--text-secondary) hover:text-(--text-primary)"
        >
          {colorMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>

        {/* GitHub Star Link */}
        <a
          href="https://github.com/jsy1023/AtomDesignToken"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-(--border-subtle) bg-(--bg-secondary) hover:bg-(--bg-primary) text-sm font-medium text-(--text-secondary) hover:text-(--text-primary) transition-colors group"
          title={t('common.starOnGitHub', 'Star on GitHub')}
        >
          <Star className="w-4 h-4 text-(--atom-color-warning) fill-(--atom-color-warning) " />
          <span className="hidden sm:inline">Star</span>
          <span className="font-mono text-xs px-1.5 py-px rounded bg-(--bg-primary) border border-(--border-subtle) text-(--text-primary) font-semibold">
            {starCount !== null ? starCount : '★'}
          </span>
          <span className="sr-only">{t('accessibility.opensInNewTab', '(새 탭에서 열림)')}</span>
        </a>

        {/* Mobile Menu Toggle */}
        <NavbarToggle
          isOpen={isMobileMenuOpen}
          onToggle={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-controls="mobile-menu"
          aria-label={isMobileMenuOpen ? t('common.closeMenu', 'Close menu') : t('common.openMenu', 'Open menu')}
        />
      </NavbarActions>
    </Navbar>
    <CommandPalette
      items={searchItems}
      open={isSearchOpen}
      onOpenChange={setIsSearchOpen}
      placeholder={t('common.siteSearchPlaceholder', 'Search…')}
      emptyText={t('common.siteSearchEmpty', 'No results')}
    />
    </>
  );
}
