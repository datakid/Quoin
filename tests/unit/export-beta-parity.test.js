import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { openWorkbook } from '../../src/core/workbook.js';
import { buildWorkbook } from '../../src/core/save.js';
import { root } from './helpers.js';

const FIXED = Date.UTC(2026, 10, 14, 10, 0, 0);
const RealDate = Date;
class FixedDate extends RealDate {
  constructor(...args) {
    if (args.length === 0) super(FIXED);
    else super(...args);
  }

  static now() {
    return FIXED;
  }
}
globalThis.Date = FixedDate;

const BETA = {
  "pq_simple.xlsx no edit": '48dc0a1c442026128e64d639dae5014fc8027db3c6470bdf9db3c8168ba95876',
  "pq_simple.xlsx no edit, refresh off": '48dc0a1c442026128e64d639dae5014fc8027db3c6470bdf9db3c8168ba95876',
  "pq_simple.xlsx first query replaced": '111b84bf51d30d6b7778c29906db786f28b7497e500f889a7b14e4adcf274026',
  "plain_table.xlsx no edit": 'c48d2096373c0939d8aff08c4dcb2204b58fbfa2ee90f7d8af8d8823e10a62c1',
  "plain_table.xlsx no edit, refresh off": 'c48d2096373c0939d8aff08c4dcb2204b58fbfa2ee90f7d8af8d8823e10a62c1',
  "ms_template_query.xlsx no edit": 'a7d370c494f3a9e51370d588cab9578528355096835f96ef0a56e47a5a76009b',
  "ms_template_query.xlsx no edit, refresh off": 'a7d370c494f3a9e51370d588cab9578528355096835f96ef0a56e47a5a76009b',
  "ms_template_query.xlsx first query replaced": 'af7455626def37a0481d1b83ca73bf31df3ebaf65b8e4e509b527061df3ff848',
  "pq_vba_complex.xlsm no edit": 'cb6e3e463595c1a6234cf0872254afdd03fa939508099fb3d6d85737abdb734d',
  "pq_vba_complex.xlsm no edit, refresh off": 'cb6e3e463595c1a6234cf0872254afdd03fa939508099fb3d6d85737abdb734d',
  "pq_vba_complex.xlsm first query replaced": 'e0892c5dbfc098bf4ed98d16220c12567e311093d2802228ebae1ae774bf406b',
  "pq_vba_complex.xlsm first module view flipped": 'b4906c928faa2699b35c4bf842e877df93a53072cf9886d4c9a66372b13bfe0e',
  "xw_button07.xlsm no edit": 'd5289b3380be6728d8775b0052c89607f03966d70108d5aa2cfb6287a2bfc701',
  "xw_button07.xlsm no edit, refresh off": 'd5289b3380be6728d8775b0052c89607f03966d70108d5aa2cfb6287a2bfc701',
  "xw_button07.xlsm first module view flipped": 'cd60666286c52dd8406702b9b2a0294a1e2e1ba990ba4c7797ed41f05f5ba22a',
  "xw_macro01.xlsm no edit": '8b21a55ea002fcb57b416c3896d8aeb39ecb6cc93c01690a75efff4ac69b3696',
  "xw_macro01.xlsm no edit, refresh off": '8b21a55ea002fcb57b416c3896d8aeb39ecb6cc93c01690a75efff4ac69b3696',
  "xw_macro01.xlsm first module view flipped": 'b6436b9948d1b1116b33307a45f4fbeeea714c0008a75ef872f99b870348d7b1',
  "xw_macro02.xlsm no edit": 'c512784107cba6ef62800cef4a6f41e54acfbfd551ad7acf0a26e323f2601836',
  "xw_macro02.xlsm no edit, refresh off": 'c512784107cba6ef62800cef4a6f41e54acfbfd551ad7acf0a26e323f2601836',
  "xw_macro02.xlsm first module view flipped": '2d44e2af77d0d7e129020245e2f78d152046cbe9f62c1d7ba7d1b2195899b40c',
  "xw_macro03.xlsm no edit": '276c1ed15f3215f0a57b2e8b5325129fc3e9afa7c2b547e0e562741a75204ba8',
  "xw_macro03.xlsm no edit, refresh off": '276c1ed15f3215f0a57b2e8b5325129fc3e9afa7c2b547e0e562741a75204ba8',
  "xw_macro03.xlsm first module view flipped": 'b6c6d44a3a3c7ffb3ee092a138ac716fd7c7de43b2c60b723c675422d7aade63',
  "xw_macro04.xlsm no edit": 'c48fcc5c814bd620648117a6a2b0c67fd956ee7d6a981ce9784975a5f3c79ec7',
  "xw_macro04.xlsm no edit, refresh off": 'c48fcc5c814bd620648117a6a2b0c67fd956ee7d6a981ce9784975a5f3c79ec7',
  "xw_macro04.xlsm first module view flipped": '6c1b564613477ed1c34af162506a11f842255fd92c6cc2729126351238d3c3e1',
  "csv-query.xlsx no edit": 'b46a62e9af9b5fa73c6f346e8129cc465b185886e365a34f6073a2a8b0360057',
  "csv-query.xlsx no edit, refresh off": 'b46a62e9af9b5fa73c6f346e8129cc465b185886e365a34f6073a2a8b0360057',
  "csv-query.xlsx first query replaced": '09d42285298dcd3cabcbd84899017cf44fb564dc4e0fa80e4730fc50c02e7fa4',
  "mixed.xlsm no edit": 'cc41ea3e2a72afd3f7454b29ad43887c46891d53868d5e4269198cd869793725',
  "mixed.xlsm no edit, refresh off": 'cc41ea3e2a72afd3f7454b29ad43887c46891d53868d5e4269198cd869793725',
  "mixed.xlsm first query replaced": '83874604882414dc8d797100371cd4659f49fbdc93c6a08b6b182a4ec99d2355',
  "mixed.xlsm first module view flipped": '926ef1cc808e3950aa2638a8756c9d4f9d1a0be4c5360c336a964a6e3a0fd75c',
  "signed.xlsm no edit": '9b870ab9688a9b58294e373b5bb654136804af8727a38e7ab7e8981610f08af9',
  "signed.xlsm no edit, refresh off": '9b870ab9688a9b58294e373b5bb654136804af8727a38e7ab7e8981610f08af9',
  "signed.xlsm first query replaced": 'ec6f06d71e97fec97d68510d2d7737a5209f2917bf8d706c9ba2d2a8e0bbce1c',
  "signed.xlsm first module view flipped": '996a70f3264018c4d577e68c97e31a10528a0a3d70df604aeed82d5491d2d8b0',
  "big-grid.xlsx no edit": '037f2ca34902ea1fe02f13745bc99aa08f223cb0ddc3ba7d88aa88e4c5def779',
  "big-grid.xlsx no edit, refresh off": '037f2ca34902ea1fe02f13745bc99aa08f223cb0ddc3ba7d88aa88e4c5def779',
  "big-grid.xlsx first query replaced": '8db3cc2e4570b4fb03879014cefd7265f12328aaf36b0ce6c2118e555f9b93a9',
  "long-run.xlsx no edit": '302c97dc68523cd91f2f9931f086eb9c649e9eab2a716015bad19d3b5bc9e5f6',
  "long-run.xlsx no edit, refresh off": '302c97dc68523cd91f2f9931f086eb9c649e9eab2a716015bad19d3b5bc9e5f6',
  "long-run.xlsx first query replaced": '5cd60289ef227e6bc50b7d7ea6076c3404ab93a87ff1f00a87891fd4d205a188'
};

const FILES = [
  ['external', ['pq_simple.xlsx', 'plain_table.xlsx', 'ms_template_query.xlsx', 'pq_vba_complex.xlsm', 'xw_button07.xlsm', 'xw_macro01.xlsm', 'xw_macro02.xlsm', 'xw_macro03.xlsm', 'xw_macro04.xlsm']],
  ['workbooks', ['csv-query.xlsx', 'mixed.xlsm', 'signed.xlsm', 'big-grid.xlsx', 'long-run.xlsx']]
];
const NEW_M = 'let\n    Source = 2\nin\n    Source';
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

async function scenarios() {
  const out = {};
  for (const [dir, names] of FILES) {
    for (const name of names) {
      const wb = await openWorkbook(new Uint8Array(readFileSync(join(root, 'tests', 'fixtures', dir, name))), name);
      const run = async (label, options) => {
        out[`${name} ${label}`] = sha((await buildWorkbook(wb, { acknowledgeSignature: true, ...options })).bytes);
      };
      await run('no edit', {});
      await run('no edit, refresh off', { refreshOnLoad: false });
      if (wb.queries.length) await run('first query replaced', { queryEdits: new Map([[wb.queries[0].name, NEW_M]]) });
      const module = wb.vba && wb.vba.project ? wb.vba.project.modules.find((m) => m.model) : null;
      if (module) await run('first module view flipped', { vbaEdits: new Map([[module.name, `${module.model.visible}\nDim quoinParityProbe As Long`]]) });
    }
  }
  return out;
}

test('a single file saved with the same clock gives the bytes that beta gave, for 44 saves of 14 workbooks', async () => {
  const now = await scenarios();
  assert.equal(Object.keys(BETA).length, 44);
  assert.deepEqual(Object.keys(now), Object.keys(BETA));
  for (const key of Object.keys(BETA)) assert.equal(now[key], BETA[key], key);
});

test('the saves cover query edits, module edits, refresh off and no edit, in plain, macro and signed workbooks', () => {
  const keys = Object.keys(BETA);
  for (const kind of ['no edit', 'no edit, refresh off', 'first query replaced', 'first module view flipped']) assert.ok(keys.filter((k) => k.endsWith(` ${kind}`)).length >= 5, kind);
  assert.ok(keys.some((k) => k.startsWith('signed.xlsm')) && keys.some((k) => k.startsWith('xw_macro01.xlsm')) && keys.some((k) => k.startsWith('pq_simple.xlsx')));
});
