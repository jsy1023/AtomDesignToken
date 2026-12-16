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
 });
});
