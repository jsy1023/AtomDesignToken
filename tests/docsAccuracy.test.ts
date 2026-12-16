import { describe, it, expect } from 'vitest';
import fs from 'node:fs'; import path from 'node:path';
const read=(f:string)=>fs.readFileSync(path.join(process.cwd(),f),'utf-8');
describe('docs accuracy vs CLI',()=>{
 it('every atomsystem command in READMEs exists in CLI dispatch',()=>{
   const cli=read('src/cli.ts');
   const cmds=new Set<string>();
   for (const f of ['README.md','README.ko.md','README.ja.md'])
     for (const m of read(f).matchAll(/atomsystem ([a-z][a-z:-]*)/g)) cmds.add(m[1]);
   for (const c of cmds) expect(cli, c).toContain(`case '${c}':`);
 });
 it('README tables document plan/tokens/instructions',()=>{
   for (const f of ['README.md','README.ko.md']) {
     const s=read(f);
     expect(s).toContain('plan --check'); expect(s).toContain('tokens --audit');
     expect(s).toContain('atomsystem instructions');
   }
 });
});
