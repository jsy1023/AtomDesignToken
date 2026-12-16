import { describe, it, expect } from 'vitest';
import fs from 'node:fs'; import path from 'node:path';
const read=(f:string)=>fs.readFileSync(path.join(process.cwd(),f),'utf-8');
describe('on-primary/inverse semantic tokens',()=>{
 it('SSOT defines text.onPrimary and text.inverse',()=>{
   const t=JSON.parse(read('tokens/tokens.json'));
   expect(t.theme.semantic.text.onPrimary.variable).toBe('--atom-text-on-primary');
   expect(t.theme.semantic.text.inverse.variable).toBe('--atom-text-inverse');
 });
 it('base CSS uses semantic tokens, not palette-white or raw #ffffff text',()=>{
   for(const f of ['css/base/buttons.css','css/base/forms.css','css/base/surfaces.css']){
     const css=read(f);
     expect(css,f).not.toContain('var(--atom-palette-white)');
     expect(css,f).not.toMatch(/color:\s*#ffffff/);
   }
   expect(read('css/base/buttons.css')).toContain('var(--atom-text-on-primary)');
 });
});
