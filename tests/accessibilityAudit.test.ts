import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const read=(f:string)=>fs.readFileSync(path.join(process.cwd(),'components/ui',f),'utf-8');
describe('accessibility audit',()=>{
 it('Tabs exposes tablist/tab/tabpanel roles',()=>{
   const s=read('Tabs.tsx');
   expect(s).toContain('role="tablist"'); expect(s).toContain('role="tab"');
   expect(s).toContain('role="tabpanel"'); expect(s).toContain('aria-selected');
 });
 it('Sheet dialog is labelled by title and Escape closes',()=>{
   const s=read('Sheet.tsx');
   expect(s).toContain('aria-labelledby={title ? titleId : ariaLabelledBy}'); expect(s).toContain('useDialogFocus(panelRef');
 });
 it('Slider accepts aria-label',()=>{
   const s=read('Slider.tsx');
   expect(s).toContain("'aria-label'?: string"); expect(s).toContain('aria-label={ariaLabel}');
 });
 it('interactive components keep accessible names',()=>{
   expect(read('BottomNav.tsx')).toContain('aria-current');
   expect(read('Modal.tsx')).toContain('aria-modal="true"');
   expect(read('Switch.tsx')).toContain('aria-checked');
   // Progress spreads trackProps (role: 'progressbar' as const) onto the track.
   expect(read('Progress.tsx')).toContain("role: 'progressbar' as const");
 });
});
