'use client';

import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Checkbox, Input, Separator } from '../ui';
import { Check, Layers } from 'lucide-react';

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
    brand: getLocalized('AtomSystem', 'AtomSystem', 'AtomSystem'),
    headline: getLocalized('토큰 하나로 브랜드 전체를 바꿉니다', 'One token set rebrands the whole product', 'トークン一つでブランド全体を切り替えます'),
    subcopy: getLocalized('등록된 컴포넌트만으로 조립한 화면은 테마 교체에도 구조가 그대로 유지됩니다.', 'Screens assembled only from registered components keep their structure through every theme swap.', '登録済みコンポーネントだけで組み立てた画面は、テーマを替えても構造がそのまま保たれます。'),
    features: [
      getLocalized('시맨틱 토큰 기반 테마 교체', 'Semantic-token theme swapping', 'セマンティックトークンによるテーマ切替'),
      getLocalized('컴포넌트 레지스트리 단일 기준', 'One component registry as the source of truth', 'コンポーネントレジストリが単一基準'),
      getLocalized('Figma 핸드오프까지 한 흐름', 'One flow through to Figma handoff', 'Figmaハンドオフまで一つの流れ'),
    ],
    title: getLocalized('다시 오신 것을 환영합니다', 'Welcome back', 'おかえりなさい'),
    subtitle: getLocalized('계정으로 로그인해 작업을 이어가세요.', 'Sign in to your account to continue.', 'アカウントにログインして作業を続けてください。'),
    email: getLocalized('이메일', 'Email', 'メールアドレス'),
    emailPlaceholder: getLocalized('you@company.com', 'you@company.com', 'you@company.com'),
    emailError: getLocalized('올바른 이메일 형식을 입력하세요.', 'Enter a valid email address.', '正しいメール形式で入力してください。'),
    password: getLocalized('비밀번호', 'Password', 'パスワード'),
    passwordPlaceholder: getLocalized('비밀번호 입력', 'Enter your password', 'パスワードを入力'),
    passwordError: getLocalized('비밀번호는 8자 이상이어야 합니다.', 'Password must be at least 8 characters.', 'パスワードは8文字以上必要です。'),
    remember: getLocalized('로그인 상태 유지', 'Keep me signed in', 'ログイン状態を保持'),
    forgot: getLocalized('비밀번호 찾기', 'Forgot password?', 'パスワードをお忘れですか'),
    submit: getLocalized('로그인', 'Sign in', 'ログイン'),
    submitting: getLocalized('로그인 중…', 'Signing in…', 'ログイン中…'),
    social: getLocalized('또는 다음으로 계속', 'or continue with', 'または次で続行'),
    google: getLocalized('Google로 계속', 'Continue with Google', 'Googleで続行'),
    github: getLocalized('GitHub로 계속', 'Continue with GitHub', 'GitHubで続行'),
    noAccount: getLocalized('계정이 없으신가요?', 'No account yet?', 'アカウントをお持ちでないですか？'),
    signUp: getLocalized('회원가입', 'Create one', '新規登録'),
    successTitle: getLocalized('로그인되었습니다', 'Signed in', 'ログインしました'),
    successBody: getLocalized('대시보드로 이동합니다. 잠시만 기다려 주세요.', 'Taking you to the dashboard. One moment.', 'ダッシュボードへ移動します。少々お待ちください。'),
  };
}

export function LoginScreenBlock({ locale: localeProp }: { locale?: BlockLocale } = {}) {
  const locale = useBlockLocale(localeProp);
  const copy = getCopy(locale);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [state, setState] = useState<'idle' | 'submitting' | 'done'>('idle');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextEmailError = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : copy.emailError;
    const nextPasswordError = password.length >= 8 ? '' : copy.passwordError;
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    if (nextEmailError || nextPasswordError) return;
    setState('submitting');
    window.setTimeout(() => setState('done'), 700);
  };

  return (
    <div className="atom-u-flex atom-u-flex-col atom-u-md-flex-row atom-u-overflow-hidden atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-text-text-primary">
      <div className="atom-u-flex-1 atom-u-flex atom-u-flex-col atom-u-justify-center atom-u-gap-8 atom-u-p-6 atom-u-bg-bg-secondary-40 atom-u-border-b atom-u-border-border-subtle">
        <div className="atom-u-flex atom-u-items-center atom-u-gap-2">
          <span className="atom-u-flex atom-u-items-center atom-u-justify-center atom-u-w-8 atom-u-h-8 atom-u-rounded-radius-sm atom-u-bg-accent-primary atom-u-text-white">
            <Layers className="atom-u-w-4 atom-u-h-4" />
          </span>
          <span className="atom-u-text-sm atom-u-font-bold atom-u-text-text-primary">{copy.brand}</span>
        </div>
        <div className="atom-u-space-y-3">
          <div className="atom-u-text-2xl atom-u-font-bold atom-u-leading-tight atom-u-text-text-primary">
            {copy.headline}
          </div>
          <p className="atom-u-text-sm atom-u-leading-relaxed atom-u-text-text-secondary">{copy.subcopy}</p>
          <ul className="atom-u-space-y-2 atom-u-list-none atom-u-m-0 atom-u-p-0">
            {copy.features.map((feature) => (
              <li key={feature} className="atom-u-flex atom-u-items-center atom-u-gap-2 atom-u-text-sm atom-u-text-text-primary">
                <Check className="atom-u-w-4 atom-u-h-4 atom-u-text-color-success atom-u-shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="atom-u-flex-1 atom-u-flex atom-u-items-center atom-u-justify-center atom-u-p-6">
        <Card className="atom-u-w-full atom-u-max-w-md atom-u-p-6">
          <div className="atom-u-text-xl atom-u-font-bold atom-u-text-text-primary">{copy.title}</div>
          <p className="atom-u-text-sm atom-u-text-text-secondary atom-u-mt-1 atom-u-mb-5">{copy.subtitle}</p>

          {state === 'done' ? (
            <Alert variant="success" title={copy.successTitle} description={copy.successBody} />
          ) : (
            <form onSubmit={handleSubmit} noValidate className="atom-u-space-y-4">
              <Input
                type="email"
                locale={locale}
                label={copy.email}
                placeholder={copy.emailPlaceholder}
                autoComplete="email"
                value={email}
                error={emailError || undefined}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (emailError) setEmailError('');
                }}
              />
              <Input
                type="password"
                locale={locale}
                label={copy.password}
                placeholder={copy.passwordPlaceholder}
                autoComplete="current-password"
                passwordToggle
                value={password}
                error={passwordError || undefined}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (passwordError) setPasswordError('');
                }}
              />
              <div className="atom-u-flex atom-u-items-center atom-u-justify-between atom-u-gap-2">
                <Checkbox label={copy.remember} defaultChecked />
                <Button variant="ghost" size="sm">
                  {copy.forgot}
                </Button>
              </div>
              <Button
                variant="primary"
                className="atom-u-w-full"
                disabled={state === 'submitting'}
                onClick={handleSubmit}
              >
                {state === 'submitting' ? copy.submitting : copy.submit}
              </Button>
              <Separator label={copy.social} />
              <div className="atom-u-grid atom-u-grid-cols-2 atom-u-gap-2">
                <Button variant="secondary">{copy.google}</Button>
                <Button variant="secondary">{copy.github}</Button>
              </div>
              <div className="atom-u-flex atom-u-items-center atom-u-justify-center atom-u-gap-1 atom-u-text-sm atom-u-text-text-secondary">
                <span>{copy.noAccount}</span>
                <Button variant="ghost" size="sm">
                  {copy.signUp}
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
