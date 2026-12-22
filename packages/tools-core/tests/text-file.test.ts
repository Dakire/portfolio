import { describe, expect, it } from 'vitest';
import { decodeText, eolOf } from '../src/text-file.js';

describe('lecture de fichiers', () => {
  it('reconnaît les encodages et refuse le binaire', () => {
    const utf8 = new TextEncoder().encode('été');
    expect(decodeText(utf8)).toEqual({ text: 'été', encoding: 'utf-8' });
    expect(decodeText(Uint8Array.of(0xef, 0xbb, 0xbf, ...utf8))).toEqual({
      text: 'été',
      encoding: 'utf-8-bom',
    });
    expect(decodeText(Uint8Array.of(0xe9, 0x74, 0xe9))).toEqual({
      text: 'été',
      encoding: 'windows-1252',
    });
    expect(decodeText(Uint8Array.of(0xff, 0xfe, 0xe9, 0))).toEqual({
      text: 'é',
      encoding: 'utf-16le',
    });
    expect(decodeText(Uint8Array.of(0xfe, 0xff, 0, 0xe9))).toEqual({
      text: 'é',
      encoding: 'utf-16be',
    });
    expect(decodeText(Uint8Array.of(0x89, 0x50, 0, 1))).toBeNull();
  });
  it('reconnaît les fins de ligne', () => {
    expect(['a', 'a\nb', 'a\r\nb', 'a\rb', 'a\r\nb\n'].map(eolOf)).toEqual([
      'none',
      'lf',
      'crlf',
      'cr',
      'mixed',
    ]);
  });
});
