import { QuoinError } from '../../core/errors.js';
import { applyChangeSet } from '../../core/save.js';
import { checkSection } from '../../core/m/engine.js';
import { sha256Bytes } from '../index/hash.js';
import { zipClock } from './collect.js';
import { planChanges, reportRow } from './changes.js';
import { executeTransform } from './transform.js';
import { withInjectTokens } from '../resolve/tokens.js';

const withoutTexts = ({ texts, ...rest }) => rest;

export async function executeFile(wb, filePlan, { now, recipe, meta, runId = '', acknowledgeSignature = false, alignText, includeTexts = false, shouldStop = () => false }) {
  recipe = withInjectTokens(recipe, meta || { name: wb.fileName, relPath: wb.fileName });
  if (recipe.recipe === 'transform') return executeTransform(wb, filePlan, recipe, { now, meta, runId, shouldStop, apply: (changeSet) => applyChangeSet(wb, changeSet, { now: zipClock(now), refreshOnLoad: false, checkSection }) });
  const started = performance.now();
  const file = meta || { name: wb.fileName, relPath: wb.fileName };
  const warnings = wb.warnings.map((w) => (w.part ? { code: w.code, part: w.part } : { code: w.code }));
  let planned;
  try {
    planned = await planChanges(wb, filePlan, recipe, { acknowledgeSignature, alignText, shouldStop });
  } catch (e) {
    if (!(e instanceof QuoinError)) throw e;
    const rows = filePlan.actions.map((action) => reportRow(file, action, recipe, { run_id: runId, verdict: 'failed', reason_code: e.code, verified: false, duration_ms: Math.round(performance.now() - started) }));
    return { fileId: filePlan.fileId, bytes: null, sha256: null, changes: [], warnings, rows };
  }
  const { changeSet, outcomes } = planned;
  const rowsFor = (settle) =>
    filePlan.actions.map((action, i) => {
      const o = outcomes[i];
      return reportRow(file, action, recipe, { run_id: runId, old_hash: o.old_hash, new_hash: o.new_hash, reason: o.reason || '', ...settle(o), duration_ms: Math.round(performance.now() - started) });
    });
  const changes = outcomes.filter((o) => o.change).map((o) => (includeTexts ? o.change : withoutTexts(o.change)));
  const none = { fileId: filePlan.fileId, bytes: null, sha256: null, changes: [], warnings };
  if (!changes.length) return { ...none, rows: rowsFor((o) => ({ verdict: o.verdict, reason_code: o.reason_code, verified: o.verdict === 'unchanged' })) };
  let written;
  try {
    written = await applyChangeSet(wb, changeSet, { now: zipClock(now), refreshOnLoad: false, checkSection });
  } catch (e) {
    if (!(e instanceof QuoinError)) throw e;
    const verdict = e.code === 'write.selfcheck' ? 'not-released' : 'failed';
    return { ...none, rows: rowsFor((o) => (o.change ? { verdict, reason_code: e.code, reason: e.code === 'm.parse' ? `The query is not valid M. ${e.message}` : '', verified: false } : { verdict: o.verdict, reason_code: o.reason_code, verified: o.verdict === 'unchanged' })) };
  }
  const sha256 = await sha256Bytes(written.bytes);
  const notApplied = outcomes.filter((o) => o.warning).map((o) => o.warning);
  return { fileId: filePlan.fileId, bytes: written.bytes, sha256, changes, warnings: [...warnings, ...notApplied], rows: rowsFor((o) => ({ verdict: o.verdict, reason_code: o.reason_code, verified: o.verdict === 'changed' || o.verdict === 'unchanged', signature_removed: o.verdict === 'changed' && written.signatureRemoved })) };
}

export function failedResult(filePlan, code, { recipe, meta, runId = '' }) {
  const rows = filePlan.actions.map((action) => reportRow(meta, action, recipe, { run_id: runId, verdict: 'failed', reason_code: code, verified: false }));
  return { fileId: filePlan.fileId, bytes: null, sha256: null, changes: [], warnings: [], rows };
}
