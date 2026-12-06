import { isQuoinError } from '../../core/errors.js';

export const REFUSAL_CODES = ['file.xls', 'file.xlsb', 'file.encrypted', 'file.strict', 'file.ods', 'file.notWorkbook', 'file.tooLarge', 'file.unsupportedExtension', 'file.lockFile'];

export const SKIPPED_CODES = ['file.unsupportedExtension', 'file.lockFile'];

export const fileVerdict = (code) => (code.startsWith('skip.') || SKIPPED_CODES.includes(code) ? 'skipped' : 'refused');

export function refusalFor(error) {
  if (!isQuoinError(error)) return null;
  if (REFUSAL_CODES.includes(error.code)) return error.code;
  if (error.code === 'zip.encrypted') return 'file.encrypted';
  if (error.code.startsWith('limit.')) return 'file.tooLarge';
  if (error.code !== 'zip.eocd' && (error.code.startsWith('zip.') || error.code.startsWith('xml.'))) return error.code;
  return 'file.notWorkbook';
}
