'use client';

import React, { useEffect, useState } from 'react';
import { Alert, Avatar, Badge, Button, Card, Input, Switch, Textarea } from '../ui';
import { Bell, Moon, Sun, User } from 'lucide-react';

type BlockLocale = 'ko' | 'en' | 'ja';

/**
 * Locale for block copy without a framework i18n dependency: pass
 * `locale` explicitly, or it follows <html lang> / the browser language
 * after mount (initial render uses 'ko', the system default).
 */
function useBlockLocale(localeProp?: BlockLocale): BlockLocale {
  const [detected, setDetected] = useState<BlockLocale>('ko');
  useEffect(() => {
    if (localeProp) return;
    const lang = (document.documentElement.lang || navigator.language || '').toLowerCase();
    if (lang.startsWith('ja')) setDetected('ja');
    else if (lang.startsWith('en')) setDetected('en');
    else if (lang.startsWith('ko')) setDetected('ko');
  }, [localeProp]);
  return localeProp ?? detected;
}

function getCopy(locale: BlockLocale) {
  const getLocalized = (ko: string, en: string, ja: string) => ({ ko, en, ja }[locale]);
  return {
    title: getLocalized('설정', 'Settings', '設定'),
    subtitle: getLocalized('프로필, 알림, 테마를 한곳에서 관리합니다.', 'Manage your profile, notifications, and theme in one place.', 'プロフィール、通知、テーマを一か所で管理します。'),
    sections: [
      getLocalized('프로필', 'Profile', 'プロフィール'),
      getLocalized('알림', 'Notifications', '通知'),
      getLocalized('테마', 'Theme', 'テーマ'),
    ],
    profileTitle: getLocalized('프로필', 'Profile', 'プロフィール'),
    name: getLocalized('이름', 'Name', '名前'),
    email: getLocalized('이메일', 'Email', 'メールアドレス'),
    role: getLocalized('역할', 'Role', '役割'),
    bio: getLocalized('소개', 'Bio', '自己紹介'),
    bioPlaceholder: getLocalized('팀에 자신을 소개해 주세요.', 'Introduce yourself to the team.', 'チームに自己紹介してください。'),
    notificationsTitle: getLocalized('알림', 'Notifications', '通知'),
    toggles: [
      {
        label: getLocalized('이메일 알림', 'Email notifications', 'メール通知'),
        description: getLocalized('주간 요약과 중요한 변경 사항을 메일로 받습니다.', 'Weekly digest and important changes by email.', '週間サマリーと重要な変更をメールで受け取ります。'),
      },
      {
        label: getLocalized('멘션 알림', 'Mention alerts', 'メンション通知'),
        description: getLocalized('누군가 나를 언급하면 즉시 알려줍니다.', 'Get notified right away when someone mentions you.', '誰かがあなたをメンションしたらすぐ知らせます。'),
      },
      {
        label: getLocalized('제품 업데이트', 'Product updates', '製品アップデート'),
        description: getLocalized('새 기능과 릴리스 소식을 받습니다.', 'News about new features and releases.', '新機能とリリースのお知らせを受け取ります。'),
      },
    ],
    themeTitle: getLocalized('테마', 'Theme', 'テーマ'),
    themeDescription: getLocalized('화면 모드를 고르면 토큰만 교체되고 구조는 그대로 유지됩니다.', 'Picking a mode swaps tokens only — the structure stays put.', 'モードを選ぶとトークンだけが替わり、構造はそのまま保たれます。'),
    light: getLocalized('라이트', 'Light', 'ライト'),
    dark: getLocalized('다크', 'Dark', 'ダーク'),
    accent: getLocalized('브랜드 액센트', 'Brand accent', 'ブランドアクセント'),
    save: getLocalized('변경 사항 저장', 'Save changes', '変更を保存'),
    cancel: getLocalized('취소', 'Cancel', 'キャンセル'),
    savedTitle: getLocalized('저장되었습니다', 'Saved', '保存しました'),
    savedBody: getLocalized('설정이 계정에 반영되었습니다.', 'Your settings now apply to your account.', '設定がアカウントに反映されました。'),
    defaultName: getLocalized('김수영', 'Suyoung Kim', 'キム・スヨン'),
    dirty: getLocalized('저장되지 않은 변경 사항', 'Unsaved changes', '未保存の変更があります'),
  };
}

const SECTION_ICONS = [User, Bell, Moon];

export function SettingsPanelBlock({ locale: localeProp }: { locale?: BlockLocale } = {}) {
  const locale = useBlockLocale(localeProp);
  const copy = getCopy(locale);
  const [section, setSection] = useState(0);
  const [name, setName] = useState(copy.defaultName);
  const [email, setEmail] = useState('suyoung@atomground.com');
  const [role, setRole] = useState('Product Designer');
  const [bio, setBio] = useState('');
  const [toggles, setToggles] = useState([true, true, false]);
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  // Last saved snapshot: Cancel restores it instead of only clearing
  // the dirty flag while the edited values stay on screen.
  const [savedState, setSavedState] = useState({
    name: copy.defaultName,
    email: 'suyoung@atomground.com',
    role: 'Product Designer',
    bio: '',
    toggles: [true, true, false],
    mode: 'light' as 'light' | 'dark',
  });
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);

  const touch = () => {
    setDirty(true);
    setSaved(false);
  };

  const handleSave = () => {
    setSavedState({ name, email, role, bio, toggles, mode });
    setDirty(false);
    setSaved(true);
  };

  const handleCancel = () => {
    setName(savedState.name);
    setEmail(savedState.email);
    setRole(savedState.role);
    setBio(savedState.bio);
    setToggles(savedState.toggles);
    setMode(savedState.mode);
    setDirty(false);
    setSaved(false);
  };

  return (
    <div className="atom-u-overflow-hidden atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-text-text-primary">
      <div className="atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-justify-between atom-u-gap-3 atom-u-px-5 atom-u-py-4 atom-u-border-b atom-u-border-border-subtle">
        <div>
          <div className="atom-u-text-base atom-u-font-bold atom-u-text-text-primary">{copy.title}</div>
          <div className="atom-u-text-xs atom-u-text-text-secondary">{copy.subtitle}</div>
        </div>
        {dirty && <Badge variant="warning">{copy.dirty}</Badge>}
      </div>

      <div className="atom-u-flex atom-u-flex-col atom-u-md-flex-row">
        <div
          role="tablist"
          aria-label={copy.title}
          className="atom-u-flex atom-u-flex-row atom-u-flex-wrap atom-u-md-flex-col atom-u-gap-1 atom-u-p-3 atom-u-md-w-56 atom-u-shrink-0 atom-u-bg-bg-secondary-40 atom-u-border-b atom-u-border-border-subtle"
        >
          {copy.sections.map((label, index) => {
            const Icon = SECTION_ICONS[index];
            return (
              <Button
                key={label}
                role="tab"
                aria-selected={section === index}
                variant={section === index ? 'primary' : 'ghost'}
                className="atom-u-justify-start"
                onClick={() => setSection(index)}
              >
                <Icon className="atom-u-w-4 atom-u-h-4" />
                {label}
              </Button>
            );
          })}
        </div>

        <div className="atom-u-flex-1 atom-u-min-w-0 atom-u-p-5 atom-u-space-y-4">
          {saved && <Alert variant="success" title={copy.savedTitle} description={copy.savedBody} />}

          {section === 0 && (
            <Card className="atom-u-p-5 atom-u-space-y-4">
              <div className="atom-u-flex atom-u-items-center atom-u-gap-3">
                <Avatar fallback="SY" size="lg" status="online" locale={locale} />
                <div>
                  <div className="atom-u-text-sm atom-u-font-semibold atom-u-text-text-primary">{name}</div>
                  <div className="atom-u-text-xs atom-u-text-text-muted">suyoung@atomground.com</div>
                </div>
              </div>
              <div className="atom-u-grid atom-u-grid-cols-1 atom-u-sm-grid-cols-2 atom-u-gap-3">
                <Input
                  locale={locale}
                  label={copy.name}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    touch();
                  }}
                />
                <Input
                  locale={locale}
                  label={copy.email}
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    touch();
                  }}
                />
              </div>
              <Input
                locale={locale}
                label={copy.role}
                value={role}
                onChange={(event) => {
                  setRole(event.target.value);
                  touch();
                }}
              />
              <Textarea
                locale={locale}
                label={copy.bio}
                placeholder={copy.bioPlaceholder}
                rows={3}
                value={bio}
                onChange={(event) => {
                  setBio(event.target.value);
                  touch();
                }}
              />
            </Card>
          )}

          {section === 1 && (
            <Card className="atom-u-p-5 atom-u-space-y-4">
              <div className="atom-u-text-sm atom-u-font-semibold atom-u-text-text-primary">
                {copy.notificationsTitle}
              </div>
              {copy.toggles.map((toggle, index) => (
                <div
                  key={toggle.label}
                  className="atom-u-flex atom-u-items-center atom-u-justify-between atom-u-gap-4 atom-u-py-2 atom-u-border-b atom-u-border-border-subtle"
                >
                  <div className="atom-u-min-w-0">
                    <div className="atom-u-text-sm atom-u-font-medium atom-u-text-text-primary">{toggle.label}</div>
                    <div className="atom-u-text-xs atom-u-text-text-secondary">{toggle.description}</div>
                  </div>
                  <Switch
                    aria-label={toggle.label}
                    checked={toggles[index]}
                    onCheckedChange={(checked) => {
                      setToggles((prev) => prev.map((value, i) => (i === index ? checked : value)));
                      touch();
                    }}
                  />
                </div>
              ))}
            </Card>
          )}

          {section === 2 && (
            <Card className="atom-u-p-5 atom-u-space-y-4">
              <div>
                <div className="atom-u-text-sm atom-u-font-semibold atom-u-text-text-primary">{copy.themeTitle}</div>
                <p className="atom-u-text-xs atom-u-text-text-secondary atom-u-mt-1">{copy.themeDescription}</p>
              </div>
              <div className="atom-u-flex atom-u-gap-2">
                <Button
                  variant={mode === 'light' ? 'primary' : 'secondary'}
                  aria-pressed={mode === 'light'}
                  onClick={() => {
                    setMode('light');
                    touch();
                  }}
                >
                  <Sun className="atom-u-w-4 atom-u-h-4" />
                  {copy.light}
                </Button>
                <Button
                  variant={mode === 'dark' ? 'primary' : 'secondary'}
                  aria-pressed={mode === 'dark'}
                  onClick={() => {
                    setMode('dark');
                    touch();
                  }}
                >
                  <Moon className="atom-u-w-4 atom-u-h-4" />
                  {copy.dark}
                </Button>
              </div>
              <div className="atom-u-flex atom-u-items-center atom-u-justify-between atom-u-gap-3">
                <span className="atom-u-text-sm atom-u-text-text-primary">{copy.accent}</span>
                <span className="atom-u-flex atom-u-items-center atom-u-gap-2">
                  <span className="atom-u-w-5 atom-u-h-5 atom-u-rounded-full atom-u-bg-accent-primary atom-u-border atom-u-border-border-subtle" />
                  <Badge variant="primary">--accent-primary</Badge>
                </span>
              </div>
            </Card>
          )}

          <div className="atom-u-flex atom-u-justify-end atom-u-gap-2">
            <Button variant="secondary" disabled={!dirty} onClick={handleCancel}>
              {copy.cancel}
            </Button>
            <Button variant="primary" disabled={!dirty} onClick={handleSave}>
              {copy.save}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
