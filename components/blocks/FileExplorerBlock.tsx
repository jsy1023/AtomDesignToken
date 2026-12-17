'use client';

import React, { useState, useEffect } from 'react';
import { Card, Button, Badge } from '../ui';
import {
  Folder,
  FolderOpen,
  FileCode,
  FileText,
  FileJson,
  ChevronRight,
  ChevronDown,
  Copy,
  Check,
  File,
} from 'lucide-react';

interface FileNode {
  id: string;
  name: string;
  type: 'folder' | 'file';
  extension?: 'tsx' | 'ts' | 'json' | 'css' | 'svg' | 'md';
  size?: string;
  updatedAt: string;
  content?: string;
  children?: FileNode[];
}

const FILE_TREE: FileNode[] = [
  {
    id: 'f-tokens',
    name: 'tokens',
    type: 'folder',
    updatedAt: '2026.11.11',
    children: [
      {
        id: 'f-color',
        name: 'color.json',
        type: 'file',
        extension: 'json',
        size: '1.8 KB',
        updatedAt: '2026.11.11 10:20',
        content: `{\n  "color": {\n    "primary": { "value": "var(--accent-primary)" },\n    "neutral": { "value": "var(--bg-primary)" }\n  }\n}`,
      },
      {
        id: 'f-space',
        name: 'spacing.json',
        type: 'file',
        extension: 'json',
        size: '1.2 KB',
        updatedAt: '2026.11.11 09:15',
        content: `{\n  "spacing": {\n    "1": { "value": "4px" },\n    "2": { "value": "8px" },\n    "4": { "value": "16px" }\n  }\n}`,
      },
    ],
  },
  {
    id: 'f-components',
    name: 'components',
    type: 'folder',
    updatedAt: '2026.11.11',
    children: [
      {
        id: 'f-btn',
        name: 'Button.tsx',
        type: 'file',
        extension: 'tsx',
        size: '3.4 KB',
        updatedAt: '2026.11.11 09:30',
        content: `export function Button({ children, variant = 'primary' }) {\n  return (\n    <button className="atom-u-px-4 atom-u-py-2 atom-u-rounded-radius atom-u-bg-accent-primary atom-u-text-white atom-u-font-medium">\n      {children}\n    </button>\n  );\n}`,
      },
      {
        id: 'f-card',
        name: 'Card.tsx',
        type: 'file',
        extension: 'tsx',
        size: '4.2 KB',
        updatedAt: '2026.11.10 16:20',
        content: `export function Card({ title, children }) {\n  return (\n    <div className="atom-u-p-4 atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary">\n      <h3>{title}</h3>\n      {children}\n    </div>\n  );\n}`,
      },
    ],
  },
];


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

export function FileExplorerBlock({ locale: localeProp }: { locale?: BlockLocale } = {}) {
  const locale = useBlockLocale(localeProp);
  const t = {
    ko: { copied: '복사됨', copyCode: '코드 복사' },
    en: { copied: 'Copied', copyCode: 'Copy Code' },
    ja: { copied: 'コピー済み', copyCode: 'コードをコピー' },
  }[locale];

  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({
    'f-tokens': true,
    'f-components': true,
  });

  const [selectedFile, setSelectedFile] = useState<FileNode>(
    FILE_TREE[0].children![0]
  );
  const [copied, setCopied] = useState(false);

  const toggleFolder = (folderId: string) => {
    setOpenFolders((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  const getFileIcon = (ext?: string) => {
    switch (ext) {
      case 'tsx':
      case 'ts':
        return <FileCode className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-accent-primary" />;
      case 'json':
        return <FileJson className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-color-warning" />;
      case 'md':
        return <FileText className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-palette-purple-500" />;
      default:
        return <File className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-text-secondary" />;
    }
  };

  const handleCopy = () => {
    if (selectedFile.content) {
      navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Card className="atom-u-flex atom-u-flex-col atom-u-md-flex-row atom-u-h-380px atom-u-overflow-hidden atom-u-transition-colors">
      {/* 1. Left Tree Nav */}
      <aside className="atom-u-w-full atom-u-md-w-56 atom-u-border-r atom-u-border-border-subtle atom-u-bg-bg-secondary-20 atom-u-p-3 atom-u-overflow-y-auto atom-u-shrink-0 atom-u-space-y-1 atom-u-text-xs">
        <div className="atom-u-text-11px atom-u-font-mono atom-u-text-text-secondary atom-u-uppercase atom-u-tracking-wider atom-u-px-2 atom-u-py-1 atom-u-mb-1">
          Project Files
        </div>
        {FILE_TREE.map((node) => {
          const isOpen = openFolders[node.id];
          return (
            <div key={node.id} className="atom-u-space-y-0-5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleFolder(node.id)}
                className="atom-u-w-full atom-u-flex atom-u-items-center atom-u-justify-start atom-u-gap-1-5 atom-u-px-2 atom-u-py-1 atom-u-text-text-secondary atom-u-hover-text-text-primary atom-u-text-left atom-u-h-auto"
              >
                {isOpen ? (
                  <ChevronDown className="atom-u-w-3 atom-u-h-3 atom-u-text-text-secondary" />
                ) : (
                  <ChevronRight className="atom-u-w-3 atom-u-h-3 atom-u-text-text-secondary" />
                )}
                {isOpen ? (
                  <FolderOpen className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-accent-primary" />
                ) : (
                  <Folder className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-text-secondary" />
                )}
                <span className="atom-u-font-medium atom-u-truncate">{node.name}</span>
              </Button>

              {isOpen && node.children && (
                <div className="atom-u-pl-4 atom-u-space-y-0-5 atom-u-border-l atom-u-border-border-subtle atom-u-ml-3">
                  {node.children.map((file) => {
                    const isSelected = selectedFile?.id === file.id;
                    return (
                      <Button
                        key={file.id}
                        variant={isSelected ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setSelectedFile(file)}
                        className={`atom-u-w-full atom-u-flex atom-u-items-center atom-u-justify-start atom-u-gap-1-5 atom-u-px-2 atom-u-py-1 atom-u-text-left atom-u-h-auto ${
                          isSelected
                            ? 'atom-u-text-accent-primary atom-u-font-semibold'
                            : 'atom-u-text-text-secondary atom-u-hover-text-text-primary'
                        }`}
                      >
                        {getFileIcon(file.extension)}
                        <span className="atom-u-truncate">{file.name}</span>
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </aside>

      {/* 2. File Preview & Code Area composed with Button & Card */}
      <main className="atom-u-flex-1 atom-u-flex atom-u-flex-col atom-u-bg-bg-primary atom-u-overflow-hidden">
        <div className="atom-u-px-4 atom-u-py-2-5 atom-u-border-b atom-u-border-border-subtle atom-u-bg-bg-secondary-30 atom-u-flex atom-u-items-center atom-u-justify-between atom-u-text-xs">
          <div className="atom-u-flex atom-u-items-center atom-u-gap-2">
            {getFileIcon(selectedFile.extension)}
            <span className="atom-u-font-mono atom-u-font-medium atom-u-text-text-primary">{selectedFile.name}</span>
            <Badge variant="neutral" className="atom-u-text-xs">
              {selectedFile.size}
            </Badge>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            className="atom-u-text-xs atom-u-py-1 atom-u-px-2-5 atom-u-flex atom-u-items-center atom-u-gap-1"
          >
            {copied ? <Check className="atom-u-w-3 atom-u-h-3 atom-u-text-color-success" /> : <Copy className="atom-u-w-3 atom-u-h-3" />}
            <span>{copied ? t.copied : t.copyCode}</span>
          </Button>
        </div>

        <div className="atom-u-flex-1 atom-u-p-4 atom-u-overflow-auto atom-u-font-mono atom-u-text-xs atom-u-leading-relaxed atom-u-bg-bg-secondary-10">
          <pre className="atom-u-text-text-primary">{selectedFile.content}</pre>
        </div>
      </main>
    </Card>
  );
}
