'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { treeAncestorIds, treeNavAction, typeaheadIndex, typeaheadQuery, type TreeNavNode, type TypeaheadState } from './keyboardNav';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { safeLinkRel } from './linkAttrs';

export interface TreeNode {
  id: string;
  label: string;
  icon?: React.ReactNode;
  children?: TreeNode[];
  /** Link target for this node. File-explorer and docs-tree nodes are
      navigation; without an anchor they cannot middle-click, copy a
      link, or be crawled. The label renders as the anchor (the node
      already holds the toggle button, so the whole node cannot be one). */
  href?: string;
  target?: React.AnchorHTMLAttributes<HTMLAnchorElement>['target'];
  rel?: string;
  /** A disabled node keeps its place but drops the href and leaves the
      tab order (anchors have no disabled attribute). */
  disabled?: boolean;
}

export interface TreeProps extends DataAttrs {
  data: TreeNode[];
  selectedId?: string;
  onSelect?: (node: TreeNode) => void;
  defaultExpandedIds?: string[];
  /** Controlled expanded node ids. Omit for uncontrolled use. */
  expandedIds?: string[];
  /** Called with the next expanded ids whenever a node expands/collapses. */
  onExpandedChange?: (expandedIds: string[]) => void;
  /** Message shown when data is empty. Defaults to the locale list-empty string. */
  emptyText?: string;
  /** Nodes are being fetched: container is aria-busy and the empty
   * message gives way to the loading message. Existing nodes stay. */
  loading?: boolean;
  /** Message shown while loading with no nodes yet. */
  loadingText?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  /** Accessible name for the tree role (e.g. "파일 탐색"). */
  'aria-label'?: string;
  /** Registered variant (manifest): dark-sidebar is the dark navigation tree. */
  variant?: 'explorer' | 'dark-sidebar';
  /** Registered type (manifest): directory is the monospace file-tree
   * presentation with solid indent guides. */
  componentType?: 'directory';
  className?: string;
}

export const Tree = React.forwardRef<HTMLDivElement, TreeProps>(function Tree({
  data,
  selectedId,
  onSelect,
  defaultExpandedIds = [],
  expandedIds: controlledExpandedIds,
  onExpandedChange,
  emptyText,
  loading,
  loadingText,
  locale,
  variant,
  componentType,
  className = '',
  'aria-label': ariaLabel,
  ...rest
}, ref) {
  // Reveal the selected node: a selectedId inside collapsed parents would
  // otherwise render no selection at all (deep link, search result, restored
  // state). Expand its ancestors on mount and whenever selectedId changes to
  // a new value; revealedForRef remembers the value already revealed so the
  // user collapsing a parent afterwards is not undone on re-render.
  const initialAncestors =
    selectedId !== undefined ? treeAncestorIds(data, selectedId) : null;
  const [uncontrolledExpandedIds, setUncontrolledExpandedIds] = useState<string[]>(() => [
    ...new Set([...defaultExpandedIds, ...(initialAncestors ?? [])]),
  ]);
  const expandedIds =
    controlledExpandedIds !== undefined ? controlledExpandedIds : uncontrolledExpandedIds;
  // Single write path so controlled parents observe every expansion change,
  // including keyboard navigation and the selected-node reveal below.
  const applyExpanded = (next: string[]) => {
    if (controlledExpandedIds === undefined) setUncontrolledExpandedIds(next);
    onExpandedChange?.(next);
  };
  const [internalSelectedId, setInternalSelectedId] = useState<string | undefined>(selectedId);
  const [focusedId, setFocusedId] = useState<string | undefined>(undefined);
  const nodeRefs = useRef(new Map<string, HTMLDivElement>());
  const typeaheadRef = useRef<TypeaheadState | null>(null);
  const revealedForRef = useRef<string | undefined>(
    initialAncestors !== null ? selectedId : undefined,
  );

  useEffect(() => {
    if (selectedId === undefined) {
      revealedForRef.current = undefined;
      return;
    }
    if (revealedForRef.current === selectedId) return;
    const ancestors = treeAncestorIds(data, selectedId);
    if (ancestors === null) return; // not loaded yet; reveal when data arrives
    revealedForRef.current = selectedId;
    if (ancestors.length > 0) {
      const base = controlledExpandedIds !== undefined ? controlledExpandedIds : uncontrolledExpandedIds;
      applyExpanded([...new Set([...base, ...ancestors])]);
    }
  }, [data, selectedId]);

  const activeSelectedId = selectedId !== undefined ? selectedId : internalSelectedId;

  // Visible nodes in render order, for APG arrow-key navigation.
  const visibleNodes = useMemo<TreeNavNode[]>(() => {
    const out: TreeNavNode[] = [];
    const walk = (nodes: TreeNode[], parentId: string | null) => {
      for (const node of nodes) {
        const hasChildren = Boolean(node.children && node.children.length > 0);
        const expanded = hasChildren && expandedIds.includes(node.id);
        out.push({ id: node.id, parentId, hasChildren, expanded, disabled: node.disabled, label: node.label });
        if (expanded) walk(node.children!, node.id);
      }
    };
    walk(data, null);
    return out;
  }, [data, expandedIds]);

  // Roving tabindex: one tab stop for the whole tree — the last focused node
  // while it is still visible, otherwise the selected/first enabled node.
  const rovingId =
    (focusedId && visibleNodes.some((n) => n.id === focusedId && !n.disabled)
      ? focusedId
      : undefined) ??
    visibleNodes.find((n) => n.id === activeSelectedId && !n.disabled)?.id ??
    visibleNodes.find((n) => !n.disabled)?.id;

  const focusNode = (id: string) => {
    setFocusedId(id);
    nodeRefs.current.get(id)?.focus();
  };

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    applyExpanded(
      expandedIds.includes(id) ? expandedIds.filter((item) => item !== id) : [...expandedIds, id]
    );
  };

  const handleSelect = (node: TreeNode) => {
    if (node.disabled) return;
    setInternalSelectedId(node.id);
    if (onSelect) {
      onSelect(node);
    }
  };

  const handleKeyDown = (node: TreeNode, e: React.KeyboardEvent) => {
    // Nested interactive elements keep their own keys: the toggle button
    // and the label anchor must not also trigger node toggle/select.
    if ((e.target as HTMLElement).closest('button, a')) return;
    // Enter activates a linked node (APG: Enter is activation, Space is
    // selection) by delegating to the label anchor, so target/rel and
    // modified clicks behave like a real link. Space keeps the existing
    // toggle/select, and href-less Enter is unchanged.
    if (e.key === 'Enter' && node.href && !node.disabled) {
      e.preventDefault();
      handleSelect(node);
      e.currentTarget.querySelector<HTMLAnchorElement>('a.atom-tree-link')?.click();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (node.children && node.children.length > 0) {
        applyExpanded(
          expandedIds.includes(node.id)
            ? expandedIds.filter((item) => item !== node.id)
            : [...expandedIds, node.id]
        );
      }
      handleSelect(node);
      return;
    }
    // Typeahead (APG tree): typing a node's first letter(s) focuses the
    // next visible match instead of arrowing through the whole tree.
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const hit = typeaheadQuery(typeaheadRef.current, e.key, Date.now());
      if (hit) {
        typeaheadRef.current = hit.state;
        const current = visibleNodes.findIndex((n) => n.id === node.id);
        const target = typeaheadIndex(
          visibleNodes.map((n) => n.label ?? ''),
          visibleNodes.map((n) => Boolean(n.disabled)),
          current,
          hit.query,
        );
        if (target !== null) { e.preventDefault(); focusNode(visibleNodes[target].id); }
        return;
      }
    }
    const action = treeNavAction(e.key, visibleNodes, node.id);
    if (!action) return;
    e.preventDefault();
    if (action.type === 'focus') focusNode(action.id);
    else if (action.type === 'expand') {
      if (!expandedIds.includes(action.id)) applyExpanded([...expandedIds, action.id]);
    } else applyExpanded(expandedIds.filter((item) => item !== action.id));
  };

  const renderNodes = (nodes: TreeNode[], level = 1) => {
    return (
      <ul className="atom-tree-list" role="group">
        {nodes.map((node, index) => {
          const hasChildren = Boolean(node.children && node.children.length > 0);
          const isExpanded = expandedIds.includes(node.id);
          const isSelected = activeSelectedId === node.id;

          return (
            <li key={node.id} className="atom-tree-item" role="none">
              <div
                ref={(el) => {
                  if (el) nodeRefs.current.set(node.id, el);
                  else nodeRefs.current.delete(node.id);
                }}
                className={`atom-tree-node ${isSelected ? 'is-selected' : ''} ${
                  node.disabled ? 'is-disabled' : ''
                }`}
                role="treeitem"
                aria-level={level}
                aria-setsize={nodes.length}
                aria-posinset={index + 1}
                aria-expanded={hasChildren ? isExpanded : undefined}
                aria-selected={isSelected}
                aria-disabled={node.disabled}
                onClick={() => {
                  setFocusedId(node.id);
                  if (hasChildren && !isExpanded) {
                    applyExpanded([...expandedIds, node.id]);
                  }
                  handleSelect(node);
                }}
                tabIndex={node.id === rovingId ? 0 : -1}
                onKeyDown={(e) => handleKeyDown(node, e)}
              >
                {hasChildren ? (
                  <button
                    type="button"
                    className={`atom-tree-toggle ${isExpanded ? 'is-expanded' : ''}`}
                    onClick={(e) => toggleExpand(node.id, e)}
                    aria-label={isExpanded ? atomLabels(locale).treeCollapse : atomLabels(locale).treeExpand}
                    tabIndex={-1}
                  >
                    ▶
                  </button>
                ) : (
                  <span className="atom-tree-toggle-spacer" aria-hidden="true" />
                )}

                {node.icon && <span className="atom-tree-icon">{node.icon}</span>}
                {node.href && !node.disabled ? (
                  // tabIndex -1: the roving tabindex owns the tree's one
                  // tab stop and Enter delegates here; the anchor still
                  // middle-clicks, copies, and crawls.
                  <a className="atom-tree-label atom-tree-link" href={node.href} target={node.target} rel={safeLinkRel(node.target, node.rel)} tabIndex={-1}>{node.label}{node.target === '_blank' && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}</a>
                ) : node.href ? (
                  <span className="atom-tree-label atom-tree-link" aria-disabled="true" tabIndex={-1}>{node.label}</span>
                ) : (
                  <span className="atom-tree-label">{node.label}</span>
                )}
              </div>

              {hasChildren && isExpanded && (
                <div className="atom-tree-children">{renderNodes(node.children!, level + 1)}</div>
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div ref={ref} className={`atom-tree${variant ? ` atom-tree--${variant}` : ''}${componentType ? ` atom-tree--${componentType}` : ''} ${className}`} role="tree" aria-label={ariaLabel} aria-busy={loading || undefined} {...pickDataAttrs(rest)}>
      {data.length === 0 ? (loading ? (
        <p className="atom-tree-loading" role="status">{loadingText ?? atomLabels(locale).optionsLoading}</p>
      ) : (
        <p className="atom-tree-empty" role="status">{emptyText ?? atomLabels(locale).listEmpty}</p>
      )) : renderNodes(data)}
    </div>
  );
});
Tree.displayName = 'Tree';
