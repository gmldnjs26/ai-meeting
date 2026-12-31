import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { promisify } from 'node:util';
import { InputError } from './errors.mjs';

const exec = promisify(execFile);
const TEXT = new Set(['.txt', '.md', '.markdown', '.csv', '.tsv', '.json', '.yaml', '.yml', '.log', '.xml']);
const DOCUMENT = new Set(['.docx', '.doc', '.rtf', '.odt', '.html', '.htm']);
// macOS에 들어 있는 PDFKit을 쓴다. 따로 설치할 것이 없다.
const PDF_SCRIPT = `ObjC.import('Quartz');
function run(argv) {
  const doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(argv[0]));
  if (doc.isNil()) throw new Error('open failed');
  return ObjC.unwrap(doc.string) || '';
}`;

function decode(buffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('euc-kr').decode(buffer); // 한국어 Excel이 저장한 CSV
  }
}

export async function extractText(name, buffer) {
  const ext = extname(name).toLowerCase();
  let text;
  if (TEXT.has(ext)) {
    text = decode(buffer);
  } else if (ext === '.pdf' || DOCUMENT.has(ext)) {
    const dir = await mkdtemp(join(tmpdir(), 'ai-meeting-'));
    try {
      const file = join(dir, `source${ext}`);
      await writeFile(file, buffer);
      const [command, args] = ext === '.pdf'
        ? ['osascript', ['-l', 'JavaScript', '-e', PDF_SCRIPT, file]]
        : ['textutil', ['-convert', 'txt', '-stdout', '-noload', file]];
      text = (await exec(command, args, { timeout: 30000, maxBuffer: 64 * 1024 * 1024 })).stdout;
    } catch (e) {
      console.error(e);
      throw new InputError(`${name}을(를) 읽지 못했어요. 파일이 손상됐거나 암호가 걸려 있을 수 있어요.`);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  } else {
    throw new InputError(`${name}: 지원하지 않는 형식이에요. PDF, Word, 텍스트, CSV 파일을 넣어 주세요.`);
  }
  text = text.replaceAll('\0', '').trim();
  if (!text) throw new InputError(`${name}에서 글자를 찾지 못했어요. 스캔한 이미지 PDF는 읽을 수 없어요.`);
  return text;
}
