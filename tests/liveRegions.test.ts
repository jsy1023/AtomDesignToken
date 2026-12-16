import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { Toast } from '../components/ui/Toast';
import { Alert } from '../components/ui/Alert';

describe('Toast/Alert live regions', () => {
  it('toast: info is polite status, danger/warning assertive alert', () => {
    expect(renderToString(React.createElement(Toast,{variant:'info',title:'a'}))).toContain('role="status"');
    expect(renderToString(React.createElement(Toast,{variant:'info',title:'a'}))).toContain('aria-live="polite"');
    expect(renderToString(React.createElement(Toast,{variant:'danger',title:'a'}))).toContain('role="alert"');
    expect(renderToString(React.createElement(Toast,{variant:'warning',title:'a'}))).toContain('aria-live="assertive"');
  });
  it('alert: success polite, destructive assertive, live override and off', () => {
    expect(renderToString(React.createElement(Alert,{variant:'success',title:'a'}))).toContain('aria-live="polite"');
    expect(renderToString(React.createElement(Alert,{variant:'destructive',title:'a'}))).toContain('role="alert"');
    expect(renderToString(React.createElement(Alert,{variant:'info',live:'assertive',title:'a'}))).toContain('aria-live="assertive"');
    expect(renderToString(React.createElement(Toast,{variant:'danger',live:'off',title:'a'}))).not.toContain('aria-live');
  });
  it('both are atomic and hide decorative icons', () => {
    expect(renderToString(React.createElement(Toast,{title:'a'}))).toContain('aria-atomic="true"');
    expect(renderToString(React.createElement(Alert,{title:'a'}))).toContain('aria-hidden="true"');
  });
});
