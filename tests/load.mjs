/* يستخرج دوال صافية من app.js بدون تشغيل الواجهة: يقرأ من بداية التعريف سطرًا سطرًا لين يكتمل */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
export const src = read;
const lines = read('app.js').split('\n');

function grab(name) {
  const at = lines.findIndex(l => l.startsWith(`function ${name}(`) || l.startsWith(`const ${name}=`));
  if (at < 0) throw new Error(`«${name}» غير موجودة في app.js. لو تغيّر اسمها حدّث tests/load.mjs`);
  for (let end = at + 1; end <= Math.min(lines.length, at + 60); end++) {
    const code = lines.slice(at, end).join('\n');
    try { new vm.Script(code); return code; } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
  }
  throw new Error(`ما اكتمل تعريف «${name}»`);
}

const NAMES = ['total', 'act', 'gcd', 'defaultRounds', 'fmtOf', 'subOf', 'subPts', 'isT', 'standings', 'prizeN', 'decOf', 'tieKey',
  'tourSort', 'openTie', 'h2h', 'tkey', 'teamStandings', 'roundDone', 'genFixed', 'restCounts', 'mexNext',
  'nm', 'sName', 'cntW', 'W_PT', 'mexLeft', 'plRounds', 'pmIds', 'pmText', 'TPL0', 'rankFor', 'pn', 'playedR', 'rankRuns', 'bigJumps', 'winRuns', 'tpls', 'regCap', 'fillTpl'];

// sched.js سكربت متصفح يصدّر بـ module لو وُجد
const sandbox = { module: { exports: {} } };
vm.runInNewContext(read('sched.js'), sandbox);
export const sched = sandbox.module.exports;
// ctx: اللي تقراه الدوال من التطبيق (الإعلان، الجماعة، اللاعبين). الاختبار يبدّله
export const ctx = { mexRound: sched.mexRound, roster: [], sDay: () => 0, fmtDate: () => '24 ديسمبر', PP: {}, group: {} };
Object.assign(ctx, { grp: () => ctx.group, ident: () => ({}), lvUrl: () => '', ppDate: v => v ? { wd: 'السبت', day: 2, month: 'يناير' } : null });
export const app = vm.runInNewContext(
  `${NAMES.map(grab).join('\n')}\n;({${NAMES.join(',')}})`, ctx);
