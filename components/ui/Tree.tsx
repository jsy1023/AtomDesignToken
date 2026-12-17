'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { treeAncestorIds, treeNavAction, type TreeNavNode } from './keyboardNav';

export interface TreeNode {
  id: string;
  label: string;
  icon?: React.ReactNode;
  children?: TreeNode[];
  disabled?: boolean;
}

export interface TreeProps {
  data: TreeNode[];
  selectedId?: string;
  onSelect?: (node: TreeNode) => void;
  defaultExpandedIds?: string[];
  className?: string;
}

export const Tree: React.FC<TreeProps> = ({
  data,
  selectedId,
  onSelect,
  defaultExpandedIds = [],
  className = '',
}) => {
  // Reveal the selected node: a selectedId inside collapsed parents would
  // otherwise render no selection at all (deep link, search result, restored
  // state). Expand its ancestors on mount and whenever selectedId changes to
  // a new value; revealedForRef remembers the value already revealed so the
  // user collapsing a parent afterwards is not undone on re-render.
  const initialAncestors =
    selectedId !== undefined ? treeAncestorIds(data, selectedId) : null;
  const [expandedIds, setExpandedIds] = useState<string[]>(() => [
    ...new Set([...defaultExpandedIds, ...(initialAncestors ?? [])]),
  ]);
  const [internalSelectedId, setInternalSelectedId] = useState<string | undefined>(selectedId);
  const [focusedId, setFocusedId] = useState<string | undefined>(undefined);
  const nodeRefs = useRef(new Map<string, HTMLDivElement>());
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
      setExpandedIds((prev) => [...new Set([...prev, ...ancestors])]);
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
        out.push({ id: node.id, parentId, hasChildren, expanded, disabled: node.disabled });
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
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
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
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (node.children && node.children.length > 0) {
        setExpandedIds((prev) =>
          prev.includes(node.id)
            ? prev.filter((item) => item !== node.id)
            : [...prev, node.id]
        );
      }
      handleSelect(node);
      return;
    }
    const action = treeNavAction(e.key, visibleNodes, node.id);
    if (!action) return;
    e.preventDefault();
    if (action.type === 'focus') focusNode(action.id);
    else if (action.type === 'expand')
      setExpandedIds((prev) => (prev.includes(action.id) ? prev : [...prev, action.id]));
    else setExpandedIds((prev) => prev.filter((item) => item !== action.id));
  };

  const renderNodes = (nodes: TreeNode[]) => {
    return (
      <ul className="atom-tree-list" role="group">
        {nodes.map((node) => {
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
                aria-expanded={hasChildren ? isExpanded : undefined}
                aria-selected={isSelected}
                aria-disabled={node.disabled}
                onClick={() => {
                  setFocusedId(node.id);
                  if (hasChildren && !isExpanded) {
                    setExpandedIds((prev) => [...prev, node.id]);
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
                    aria-label={isExpanded ? '접기' : '펼치기'}
                    tabIndex={-1}
                  >
                    ▶
                  </button>
                ) : (
                  <span className="atom-tree-toggle-spacer" aria-hidden="true" />
                )}

                {node.icon && <span className="atom-tree-icon">{node.icon}</span>}
                <span className="atom-tree-label">{node.label}</span>
              </div>

              {hasChildren && isExpanded && (
                <div className="atom-tree-children">{renderNodes(node.children!)}</div>
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className={`atom-tree ${className}`} role="tree">
      {renderNodes(data)}
    </div>
  );
};
