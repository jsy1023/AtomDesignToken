'use client';

/** Act 4 — Three-step local gateway pipeline (terminal/config/result, no icon cards). */
import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useI18n } from '@/lib/i18n';
import { CopyBar, SectionIndex, SpecBand, XRay } from './spec';

export function GatewayAct({ xray }: { xray: boolean }) {
  const { t } = useI18n();
  const steps = [
    {
      id: 'init',
      index: '01',
      title: t('home.spec.step1Title'),
      desc: t('home.spec.step1Desc'),
      command: 'npx atomsystem init --mcp',
      preview: '✓ .mcp.json\n✓ atom.manifest.json\n✓ AGENTS.md · CLAUDE.md · .cursorrules\n✓ tokens/tokens.json · css/atom-ui.css',
      href: '/guide',
      link: t('home.workflow.learnMore'),
    },
    {
      id: 'studio',
      index: '02',
      title: t('home.spec.step2Title'),
      desc: t('home.spec.step2Desc'),
      command: 'npx atomsystem studio',
      preview: '✓ Local Studio → http://localhost:4000\n✓ tokens/tokens.json (SSOT)\n✓ Figma sync · drift check (local only)',
      href: '/studio',
      link: t('home.workflow.studioGuide'),
    },
    {
      id: 'assemble',
      index: '03',
      title: t('home.spec.step3Title'),
      desc: t('home.spec.step3Desc'),
      command: 'npx atomsystem recipe login --apply',
      preview: 'validate_plan(plan) ✓\nplan --code → React / HTML / Vue\natomsystem check → 0 errors',
      href: '/recipes',
      link: t('home.workflow.cliReference'),
    },
  ];

  return (
    <SpecBand tone="secondary" testId="gateway-act">
      <SectionIndex index={t('home.spec.gateIndex')} title={t('home.spec.gateTitle')} desc={t('home.spec.gateDesc')} />
      <XRay on={xray} label="--atom-space-6 · gap-px hairline grid">
        <ol className="grid list-none grid-cols-1 gap-px border border-(--border-subtle) bg-(--border-subtle) p-0 lg:grid-cols-3">
          {steps.map((step) => (
            <li key={step.id} className="flex flex-col gap-3 bg-(--bg-primary) p-5">
              <p className="font-mono text-xs font-semibold tracking-widest text-(--accent-primary)">
                {step.index} · {step.title}
              </p>
              <p className="break-keep text-sm leading-relaxed text-(--text-secondary)">{step.desc}</p>
              <CopyBar command={step.command} />
              <pre className="flex-1 whitespace-pre-wrap break-all border border-(--border-subtle) bg-(--bg-secondary) p-3 font-mono text-xs leading-relaxed text-(--text-secondary)">
                {step.preview}
              </pre>
              <Link
                href={step.href}
                className="inline-flex items-center gap-1 text-xs font-semibold text-(--accent-primary) no-underline hover:underline"
              >
                <span>{step.link}</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </XRay>
    </SpecBand>
  );
}
