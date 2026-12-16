'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n';
import { Palette, Code2, MessageSquare } from 'lucide-react';
import { ROLE_GUIDES, type RoleLocale } from '@/lib/roleOnboarding';

const ROLE_ICONS: Record<string, React.ElementType> = {
  designer: Palette,
  developer: Code2,
  'non-designer': MessageSquare,
};

export function GuideRoleOnboarding() {
  const { locale } = useI18n();
  const loc: RoleLocale = locale === 'en' || locale === 'ja' ? locale : 'ko';
  return (
    <section aria-label="role-onboarding">
      <h2>
        {loc === 'en' ? 'Start by role' : loc === 'ja' ? '役割別スタート' : '역할별 시작하기'}
      </h2>
      <div>
        {ROLE_GUIDES.map((role) => {
          const Icon = ROLE_ICONS[role.id] ?? MessageSquare;
          return (
            <article key={role.id} id={`role-${role.id}`}>
              <h3>
                <Icon aria-hidden /> {role.title[loc]}
              </h3>
              <p>{role.summary[loc]}</p>
              <ol>
                {role.steps[loc].map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </article>
          );
        })}
      </div>
    </section>
  );
}
