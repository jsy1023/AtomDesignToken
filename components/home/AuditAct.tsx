'use client';

/** Act 2 — Before vs After: hardcoded AI output vs MCP-validated output. */
import React from 'react';
import { Badge, Button, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { SectionIndex, SpecBand, XRay } from './spec';

// Single-line template literals: these are quoted examples of the
// anti-pattern, not markup this page renders as its own UI.
const BEFORE_CODE = `<div className="bg-[#ffffff] p-[13px] rounded-[7px]">\n  <p className="text-[#9ca3af] text-[13px]">Email</p>\n  <input className="border-[#e5e7eb] p-[9px]" />\n  <button className="bg-[#3182f6] text-[#ffffff] px-[15px]">\n    Sign in\n  </button>\n</div>\n// contrast 2.4:1 — FAIL`; // atom-ignore: quoted anti-pattern example shown to the reader, not this page's UI
const AFTER_CODE = `<Card className="bg-(--bg-primary) p-(--atom-space-4)">\n  <Input label="Email" type="email" />\n  <Button variant="primary">Sign in</Button>\n</Card>\n// var(--atom-color-primary) · contrast 7.1:1 — PASS`;

export function AuditAct({ xray }: { xray: boolean }) {
  const { t } = useI18n();
  return (
    <SpecBand tone="secondary" testId="audit-act">
      <SectionIndex index={t('home.spec.auditIndex')} title={t('home.spec.auditTitle')} desc={t('home.spec.auditDesc')} />
      <div className="grid grid-cols-1 border border-(--border-subtle) bg-(--bg-primary) lg:grid-cols-2">
        {/* Without: quoted anti-pattern + flat rendering of it */}
        <div className="border-b border-(--border-subtle) lg:border-b-0 lg:border-r">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--border-subtle) px-4 py-2.5">
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-(--text-muted)">{t('home.spec.without')}</span>
            <Badge variant="destructive">{t('home.spec.auditFailBadge')}</Badge>
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-(--text-secondary)">{BEFORE_CODE}</pre>
          <div aria-hidden="true" className="border-t border-(--border-subtle) p-4">
            <div className="space-y-2 border border-(--atom-palette-gray-200) bg-(--atom-palette-white) p-3">
              <p className="text-xs text-(--atom-palette-gray-400)">{t('home.spec.email')}</p>
              <div className="h-9 border border-(--atom-palette-gray-200)" />
              <div className="bg-(--atom-palette-blue-500) px-4 py-2 text-center text-sm font-semibold text-(--atom-palette-white)">
                {t('home.spec.submit')}
              </div>
            </div>
          </div>
        </div>

        {/* With: validated code + the real registered components */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--border-subtle) px-4 py-2.5">
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-(--text-muted)">{t('home.spec.with')}</span>
            <Badge variant="success">{t('home.spec.auditPassBadge')}</Badge>
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-(--text-primary)">{AFTER_CODE}</pre>
          <div className="border-t border-(--border-subtle) p-4">
            <XRay on={xray} label="<Input> · <Button variant=primary>">
              <div className="space-y-3 border border-(--border-subtle) bg-(--bg-primary) p-4">
                <Input label={t('home.spec.email')} type="email" placeholder="teammate@company.com" autoComplete="email" />
                <Button type="button" variant="primary" className="w-full">{t('home.spec.submit')}</Button>
              </div>
            </XRay>
          </div>
        </div>
      </div>
    </SpecBand>
  );
}
