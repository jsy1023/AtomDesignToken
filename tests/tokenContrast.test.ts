import { describe, it, expect } from 'vitest';
import fs from 'node:fs'; import path from 'node:path';
import { contrastRatio, auditTokenContrast } from '../lib/services/tokenContrast';
describe('token contrast',()=>{
 it('black on white is 21:1, same color 1:1',()=>{
   expect(contrastRatio('#000000','#ffffff')).toBe(21);
   expect(contrastRatio('#3182f6','#3182f6')).toBe(1);
 });
 it('audits real SSOT semantic pairs',()=>{
   const tokens=JSON.parse(fs.readFileSync(path.join(process.cwd(),'tokens/tokens.json'),'utf-8'));
   const pairs=auditTokenContrast(tokens);
   expect(pairs.length).toBeGreaterThanOrEqual(6);
   const primary=pairs.find(p=>p.foreground==='text.primary'&&p.background==='surface.primary')!;
   expect(primary.aa).toBe(true); expect(primary.ratio).toBeGreaterThan(7);
   // filled semantic colors are audited too, each with its own on-* text;
   // all pass AA since 2026-12-16
   const onFill={primary:'text.onPrimary',success:'text.onSuccess',danger:'text.onDanger',warning:'text.onWarning',info:'text.onInfo'};
   for (const [bg,fg] of Object.entries(onFill)) {
     const pair=pairs.find(p=>p.foreground===fg&&p.background===bg)!;
     expect(pair, bg).toBeTruthy(); expect(pair.aa, bg).toBe(true);
   }
 });
});
import { primaryContrastOptions } from '../lib/services/tokenContrast';
describe('primary contrast options',()=>{
 it('reports AA candidates and marks current primary',()=>{
   const tokens=JSON.parse(fs.readFileSync(path.join(process.cwd(),'tokens/tokens.json'),'utf-8'));
   const opts=primaryContrastOptions(tokens);
   expect(opts.find(o=>o.name==='palette.blue.500')!.aa).toBe(false);
   expect(opts.find(o=>o.name==='palette.blue.600')!.ratio).toBeGreaterThanOrEqual(4.5);
   expect(opts.filter(o=>o.aa).length).toBeGreaterThanOrEqual(3);
   expect(tokens.theme.semantic.primary.$value).toBe('{palette.color.blue.600}');
   expect(opts.find(o=>o.name==='palette.blue.600')!.note).toContain('현재 primary');
 });
});
