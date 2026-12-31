import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { promisify } from 'node:util';

import { InputError } from '../errors';
import { decodeText } from './decode';

const exec = promisify(execFile);

const TEXT = new Set('.txt .md .markdown .csv .tsv .json .yaml .yml .log .xml'.split(' '));
const DOCUMENT = new Set('.docx .doc .rtf .odt .html .htm'.split(' '));

/** macOS에 들어 있는 PDFKit을 쓴다. 따로 설치할 것이 없다 */
const PDF_SCRIPT = `ObjC.import('Quartz');
function run(argv) {
  const doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(argv[0]));
  if (doc.isNil()) throw new Error('open failed');
  return ObjC.unwrap(doc.string) || '';
}`;

async function convert(ext: string, buffer: Buffer): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'ai-meeting-'));
  try {
    const file = join(dir, `source${ext}`);
    await writeFile(file, buffer);
    const [command, args] =
      ext === '.pdf'
        ? ['osascript', ['-l', 'JavaScript', '-e', PDF_SCRIPT, file]]
        : ['textutil', ['-convert', 'txt', '-stdout', '-noload', file]];
    const options = { timeout: 30_000, maxBuffer: 64 * 1024 * 1024 };
    return (await exec(command as string, args as string[], options)).stdout;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function extractText(name: string, buffer: Buffer): Promise<string> {
  const ext = extname(name).toLowerCase();
  let text: string;
  if (TEXT.has(ext)) {
    text = decodeText(buffer);
  } else if (ext === '.pdf' || DOCUMENT.has(ext)) {
    try {
      text = await convert(ext, buffer);
    } catch (error) {
      console.error(error);
      throw new InputError(
        `${name}을(를) 읽지 못했어요. 파일이 손상됐거나 암호가 걸려 있을 수 있어요.`,
      );
    }
  } else {
    throw new InputError(
      `${name}: 지원하지 않는 형식이에요. PDF, Word, 텍스트, CSV 파일을 넣어 주세요.`,
    );
  }

  text = text.replaceAll('\0', '').trim();
  if (text === '') {
    throw new InputError(`${name}에서 글자를 찾지 못했어요. 스캔한 이미지 PDF는 읽을 수 없어요.`);
  }
  return text;
}
