'use client';

import React, { useState, useEffect } from 'react';
import { Link } from '@/i18n/routing';
import { usePathname } from '@/i18n/routing';
import {
  Terminal,
  Check,
  Copy,
  Star,
  Sun,
  Moon,
} from 'lucide-react';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { NAVIGATION_DEPTH, DOCS_EXTRA_LINKS, NavGroup } from '@/lib/data/navigation';
import { useI18n, LOCALES } from '@/lib/i18n';
import { useIsLocalHost } from '@/lib/hooks/useIsLocalHost';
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
} from '@/components/ui';

interface HeaderProps {
  brandColor?: string;
  rightExtra?: React.ReactNode;
}

export function Header({ brandColor, rightExtra }: HeaderProps) {
  const pathname = usePathname();
  const { theme, brandConfig, colorMode, toggleColorMode } = useThemeEditor();
  const brandName = brandConfig?.name || 'AtomSystem';
  const customLogoUrl = brandConfig?.logoUrl;
  const { locale, setLocale, t, dictionary } = useI18n();
    const visibleNavGroups = NAVIGATION_DEPTH;
  const activeBrandColor = brandColor || theme?.color?.primary || 'var(--accent-primary)';
  const [copiedCli, setCopiedCli] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [starCount, setStarCount] = useState<number | null>(null);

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

  const copyCli = () => {
    navigator.clipboard.writeText('npx atomsystem init');
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2000);
  };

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
      <div className="flex items-center gap-6">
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
          <Nav variant="default">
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
                            <span className="text-xs px-1.5 py-0.5 rounded font-mono bg-(--bg-secondary) text-(--text-primary) font-medium border border-(--border-subtle)">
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

        {/* Language Switcher: KO | EN | JA */}
        <div data-testid="language-switcher" className="flex items-center rounded-md border border-(--border-subtle) bg-(--bg-secondary) p-0.5 text-xs font-mono">
          {LOCALES.map((l) => (
            <Button
              key={l.code}
              type="button"
              variant={locale === l.code ? 'primary' : 'ghost'}
              size="sm"
              data-testid={`lang-btn-${l.code}`}
              onClick={() => setLocale(l.code)}
              className={`px-2 py-0.5 rounded text-xs transition-colors cursor-pointer h-auto ${
                locale === l.code
                  ? 'font-bold'
                  : 'text-(--text-muted) hover:text-(--text-primary)'
              }`}
              title={l.label}
            >
              {l.shortLabel}
            </Button>
          ))}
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
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-(--border-subtle) bg-(--bg-secondary) hover:bg-(--bg-primary) text-sm font-medium text-(--text-secondary) hover:text-(--text-primary) transition-colors group"
          title={t('common.starOnGitHub', 'Star on GitHub')}
        >
          <Star className="w-4 h-4 text-(--atom-color-warning) fill-(--atom-color-warning) group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline">Star</span>
          <span className="font-mono text-xs px-1.5 py-0.2 rounded bg-(--bg-primary) border border-(--border-subtle) text-(--text-primary) font-semibold">
            {starCount !== null ? starCount : '★'}
          </span>
        </a>

        <Button 
          type="button"
          variant="secondary"
          size="sm"
          onClick={copyCli}
          className="flex items-center gap-1.5 px-2.5 py-1.5 h-auto text-sm font-mono text-(--text-secondary) hover:text-(--text-primary)"
          title={t('common.copyCommand', 'Copy command')}
        >
          <Terminal className="w-3.5 h-3.5 text-(--text-secondary)" />
          <span className="hidden sm:inline">npx atomsystem init</span>
          <span className="sm:hidden">CLI</span>
          {copiedCli ? (
            <Check className="w-3 h-3 text-(--atom-color-success)" />
          ) : (
            <Copy className="w-3 h-3 text-(--text-muted)" />
          )}
        </Button>

        {/* Mobile Menu Toggle */}
        <NavbarToggle
          isOpen={isMobileMenuOpen}
          onToggle={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-controls="mobile-menu"
          aria-label={isMobileMenuOpen ? t('common.closeMenu', 'Close menu') : t('common.openMenu', 'Open menu')}
        />
      </NavbarActions>
    </Navbar>
  );
}
