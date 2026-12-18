'use client';

// Renders a composition plan with the real registered components, so the
// /recipes live preview is the screen the plan actually describes — not a
// screenshot and not a look-alike. Unknown ids degrade to a labelled box
// with their children, never to invented markup pretending to be a component.

import React from 'react';
import type { CompositionNode } from '../../packages/figma-plugin/src/compositionPlan';
import {
  Alert,
  Avatar,
  Badge,
  BottomNav,
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  Input,
  Pagination,
  Progress,
  Rating,
  Select,
  Separator,
  Sheet,
  Stepper,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@/components/ui';

function text(node: CompositionNode, key: string): string | undefined {
  const value = node.props?.[key];
  return typeof value === 'string' && value ? value : undefined;
}

function slashLabels(value: string | undefined): string[] {
  return (value ?? '').split('/').map((s) => s.trim()).filter(Boolean);
}

function parseOptions(value: string | undefined): { value: string; label: string }[] {
  return (value ?? '')
    .split(',')
    .map((pair) => pair.trim())
    .filter(Boolean)
    .map((pair) => {
      const [v, ...rest] = pair.split(':');
      return { value: v.trim(), label: rest.join(':').trim() || v.trim() };
    });
}

function PlanNode({ node }: { node: CompositionNode }) {
  const children = (node.children ?? []).map((child, index) => (
    <PlanNode key={index} node={child} />
  ));
  const label = text(node, 'children');

  switch (node.component) {
    case 'container':
    case 'layout':
      return <div className="flex flex-col gap-3 min-w-0">{children}</div>;
    case 'card':
      return (
        <Card className="p-4">
          <div className="flex flex-col gap-3 min-w-0">{children}</div>
        </Card>
      );
    case 'badge':
      return (
        <span>
          <Badge variant={text(node, 'variant')}>{label}</Badge>
        </span>
      );
    case 'button':
      return (
        <span>
          <Button
            variant={text(node, 'variant') ?? 'primary'}
            componentType={text(node, 'componentType')}
            size={text(node, 'size') === 'sm' ? 'sm' : 'md'}
          >
            {label}
          </Button>
        </span>
      );
    case 'input':
      return (
        <Input
          label={text(node, 'label')}
          placeholder={text(node, 'placeholder')}
          type={text(node, 'inputType') ?? 'text'}
          required={node.props?.required === true}
        />
      );
    case 'textarea':
      return (
        <Textarea
          label={text(node, 'label')}
          placeholder={text(node, 'placeholder')}
          rows={typeof node.props?.rows === 'number' ? node.props.rows : 4}
        />
      );
    case 'select':
      return (
        <Select
          label={text(node, 'label')}
          placeholder={text(node, 'placeholder')}
          options={parseOptions(text(node, 'options'))}
        />
      );
    case 'checkbox':
      return <Checkbox label={label} />;
    case 'switch':
      return <Switch label={label} />;
    case 'separator':
      return <Separator />;
    case 'avatar':
      return <Avatar fallback={label} alt={text(node, 'alt')} />;
    case 'alert':
      return (
        <Alert variant={text(node, 'variant') ?? 'info'} title={text(node, 'title')}>
          {label}
        </Alert>
      );
    case 'breadcrumb':
      return <Breadcrumb items={slashLabels(label).map((item) => ({ label: item }))} />;
    case 'tabs': {
      const labels = slashLabels(label);
      return (
        <Tabs defaultValue={labels[0]}>
          <TabsList>
            {labels.map((item) => (
              <TabsTrigger key={item} value={item}>
                {item}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      );
    }
    case 'progress':
      return (
        <Progress
          value={typeof node.props?.value === 'number' ? node.props.value : 60}
          variant={text(node, 'variant') === 'success' ? 'success' : 'primary'}
          aria-label={label ?? 'progress'}
        />
      );
    case 'pagination': {
      const pages = (label ?? '').split(/\s+/).filter(Boolean).length;
      return (
        <Pagination
          totalPages={typeof node.props?.totalPages === 'number' ? node.props.totalPages : Math.max(pages, 1)}
          defaultPage={typeof node.props?.currentPage === 'number' ? node.props.currentPage : 1}
        />
      );
    }
    case 'stepper': {
      const steps = slashLabels(label);
      return (
        <Stepper
          steps={steps}
          current={typeof node.props?.current === 'number' ? node.props.current : Math.min(1, steps.length)}
        />
      );
    }
    case 'rating':
      return <Rating label={label} defaultValue={4} />;
    case 'bottom-nav': {
      const items = slashLabels(label).map((item, index) => ({ id: String(index), label: item }));
      return (
        // BottomNav is a fixed bottom bar; the transformed wrapper anchors
        // it to this preview box instead of covering the viewport.
        <div
          className="relative h-16 overflow-hidden border border-(--border-subtle) rounded-(--radius-sm) bg-(--bg-primary)"
          style={{ transform: 'translateZ(0)' }}
        >
          <BottomNav items={items} />
        </div>
      );
    }
    case 'sheet':
      return (
        <Sheet trigger={text(node, 'trigger') ?? label ?? 'Sheet'} title={text(node, 'title')}>
          <div className="flex flex-col gap-3 p-4">{children}</div>
        </Sheet>
      );
    default:
      return (
        <div className="border border-dashed border-(--border-subtle) rounded-(--radius-sm) p-3">
          <p className="font-mono text-xs text-(--text-secondary) mb-2">{node.component}</p>
          {label ? <p className="text-sm text-(--text-primary)">{label}</p> : null}
          <div className="flex flex-col gap-3">{children}</div>
        </div>
      );
  }
}

export function PlanPreview({ root }: { root: CompositionNode }) {
  return (
    <div className="border border-(--border-subtle) rounded-(--radius) bg-(--bg-secondary) p-4 overflow-x-auto">
      <PlanNode node={root} />
    </div>
  );
}
