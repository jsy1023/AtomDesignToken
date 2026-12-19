'use client';

import React, { useState } from 'react';
import { Button, Card, Badge } from '@/components/ui';
import {
  Code2,
  Eye,
  Copy,
  Check,
  Monitor,
  Tablet,
  Smartphone,
  Terminal,
} from 'lucide-react';
import { BlockItem } from '@/lib/data/blocks';
import { CodeHighlight } from '@/components/common/CodeHighlight';

interface BlockViewerCardProps {
  block: BlockItem;
  children: React.ReactNode;
}

export function BlockViewerCard({ block, children }: BlockViewerCardProps) {
  const [activeTab, setActiveTab] = useState<'preview' | 'react' | 'html'>('preview');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);

  const cliCommand = `npx atomsystem add ${block.id}`;

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyCli = () => {
    navigator.clipboard.writeText(cliCommand);
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2000);
  };

  const getViewportMaxWidth = () => {
    switch (viewport) {
      case 'mobile':
        return 'atom-u-max-w-390px';
      case 'tablet':
        return 'atom-u-max-w-768px';
      default:
        return 'atom-u-max-w-full';
    }
  };

  return (
    <Card
      id={block.id}
      className="atom-u-scroll-mt-20 atom-u-overflow-hidden"
    >
      {/* 1. Block Toolbar */}
      <div className="atom-u-px-5 atom-u-py-3 atom-u-border-b atom-u-border-border-subtle atom-u-bg-bg-secondary-40 atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-justify-between atom-u-gap-3">
        {/* Left: ID & Title */}
        <div className="atom-u-flex atom-u-items-center atom-u-gap-3">
          <Badge variant="neutral" className="atom-u-font-mono atom-u-text-xs">
            {block.id}
          </Badge>
          <h2 className="atom-u-text-sm atom-u-font-semibold atom-u-text-text-primary">
            {block.title}
          </h2>
        </div>

        {/* Right Toolbar */}
        <div className="atom-u-flex atom-u-items-center atom-u-gap-2">
          {/* Viewport Resizer */}
          {activeTab === 'preview' && (
            <div className="atom-u-hidden atom-u-sm-flex atom-u-items-center atom-u-gap-0-5 atom-u-bg-bg-primary atom-u-p-0-5 atom-u-rounded atom-u-border atom-u-border-border-subtle">
              <Button
                variant={viewport === 'desktop' ? 'primary' : 'ghost'}
                size="sm"
                isIconOnly
                onClick={() => setViewport('desktop')}
                title="Desktop 100%"
                className="atom-u-p-1 atom-u-h-auto"
              >
                <Monitor className="atom-u-w-3-5 atom-u-h-3-5" />
              </Button>
              <Button
                variant={viewport === 'tablet' ? 'primary' : 'ghost'}
                size="sm"
                isIconOnly
                onClick={() => setViewport('tablet')}
                title="Tablet 768px"
                className="atom-u-p-1 atom-u-h-auto"
              >
                <Tablet className="atom-u-w-3-5 atom-u-h-3-5" />
              </Button>
              <Button
                variant={viewport === 'mobile' ? 'primary' : 'ghost'}
                size="sm"
                isIconOnly
                onClick={() => setViewport('mobile')}
                title="Mobile 390px"
                className="atom-u-p-1 atom-u-h-auto"
              >
                <Smartphone className="atom-u-w-3-5 atom-u-h-3-5" />
              </Button>
            </div>
          )}

          {/* Preview / Code Tabs */}
          <div className="atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-bg-bg-primary atom-u-p-0-5 atom-u-rounded atom-u-border atom-u-border-border-subtle">
            <Button
              variant={activeTab === 'preview' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('preview')}
              data-tab="preview"
              className="atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-px-2-5 atom-u-py-1 atom-u-text-xs atom-u-font-medium atom-u-h-auto"
            >
              <Eye className="atom-u-w-3-5 atom-u-h-3-5" />
              <span>Preview</span>
            </Button>
            <Button
              variant={activeTab === 'react' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('react')}
              data-tab="react"
              className="atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-px-2-5 atom-u-py-1 atom-u-text-xs atom-u-font-medium atom-u-h-auto"
            >
              <Code2 className="atom-u-w-3-5 atom-u-h-3-5" />
              <span>React</span>
            </Button>
            <Button
              variant={activeTab === 'html' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('html')}
              data-tab="html"
              className="atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-px-2-5 atom-u-py-1 atom-u-text-xs atom-u-font-medium atom-u-h-auto"
            >
              <Code2 className="atom-u-w-3-5 atom-u-h-3-5" />
              <span>HTML</span>
            </Button>
          </div>

          {/* CLI Add Button */}
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopyCli}
            title={cliCommand}
            className="atom-u-hidden atom-u-lg-flex atom-u-items-center atom-u-gap-1 atom-u-text-xs atom-u-font-mono"
          >
            <Terminal className="atom-u-w-3 atom-u-h-3 atom-u-text-text-primary" />
            <span>{copiedCli ? 'Copied' : cliCommand}</span>
          </Button>

          {/* Copy Code Button */}
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              handleCopyCode(
                activeTab === 'html' ? block.codeSnippets.htmlCss : block.codeSnippets.react
              )
            }
            className="atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-text-xs atom-u-font-medium"
          >
            {copiedCode ? (
              <>
                <Check className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-color-success" />
                <span className="atom-u-text-color-success atom-u-font-semibold">Copied</span>
              </>
            ) : (
              <>
                <Copy className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-text-secondary" />
                <span>Copy Code</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 2. Main Viewport */}
      <div className="atom-u-p-4 atom-u-sm-p-6 atom-u-bg-bg-secondary-30 atom-u-flex atom-u-justify-center atom-u-items-center">
        {activeTab === 'preview' ? (
          <div
            className={`atom-u-w-full atom-u-transition-all atom-u-duration-300 atom-u-mx-auto ${getViewportMaxWidth()} ${
              viewport !== 'desktop'
                ? 'atom-u-border atom-u-border-border-strong atom-u-rounded-lg atom-u-p-2 atom-u-bg-bg-primary'
                : ''
            }`}
          >
            {children}
          </div>
        ) : (
          <div className="atom-u-w-full atom-u-bg-bg-primary atom-u-rounded-md atom-u-border atom-u-border-border-subtle atom-u-overflow-hidden">
            <div className="atom-u-px-4 atom-u-py-2 atom-u-border-b atom-u-border-border-subtle atom-u-bg-bg-secondary-50 atom-u-text-xs atom-u-font-mono atom-u-text-text-secondary atom-u-flex atom-u-justify-between atom-u-items-center">
              <span>{activeTab === 'react' ? `${block.id}.tsx` : `${block.id}.html`}</span>
              <span>{activeTab === 'react' ? 'React TSX' : 'HTML / CSS'}</span>
            </div>
            <CodeHighlight
              code={activeTab === 'react' ? block.codeSnippets.react : block.codeSnippets.htmlCss}
              language={activeTab === 'react' ? 'tsx' : 'html'}
              className="atom-u-p-4 atom-u-max-h-480px"
            />
          </div>
        )}
      </div>

      {/* 3. Block Meta Footer */}
      <div className="atom-u-px-5 atom-u-py-2-5 atom-u-bg-bg-primary atom-u-border-t atom-u-border-border-subtle atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-justify-between atom-u-gap-2 atom-u-text-xs atom-u-text-text-secondary">
        <p className="atom-u-line-clamp-1 atom-u-max-w-xl">{block.description}</p>
        <div className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-shrink-0">
          <span className="atom-u-text-text-muted">Tokens:</span>
          {block.tokensUsed.map((token) => (
            <span
              key={token}
              className="atom-u-font-mono atom-u-text-xs atom-u-px-1-5 atom-u-py-0-5 atom-u-rounded atom-u-bg-bg-secondary atom-u-text-text-primary atom-u-border atom-u-border-border-subtle"
            >
              {token}
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}
