import { decodeText, eolOf, type Encoding, type Eol } from '@grichard/tools-core/text-file';
import { FolderOpen } from 'lucide-preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../lib/i18n';
import { frSpaces } from '../../lib/typo';
import { cx } from './cx';
import Field from './Field';
import { startOf } from './longText';

export type FileError = 'size' | 'binary' | 'read';
export interface Source {
  /** Toujours en fins de ligne Unix, comme la zone de texte ; celles du fichier sont gardées dans `file`. */
  text: string;
  file: { name: string; eol: Eol; encoding: Encoding } | null;
  error: FileError | null;
}
export const EMPTY_SOURCE: Source = { text: '', file: null, error: null };
const MAX_BYTES = 5 * 1024 * 1024;
const SHOWN_CHARS = 250_000;
const CUT_NOTE: Record<Lang, string> = {
  fr: 'Gros fichier : seul le début est affiché, en lecture seule, pour garder la page fluide. Le fichier est traité en entier.',
  en: 'Large file: only the beginning is shown, read-only, to keep the page smooth. The whole file is processed.',
};

/** Partie affichée d'une source. Seul un fichier est coupé : un texte tapé ou collé reste modifiable. */
export const shownText = ({ text, file }: Source): string =>
  file ? startOf(text, SHOWN_CHARS) : text;

interface Props {
  lang: Lang;
  id: string;
  fileId: string;
  label: string;
  placeholder: string;
  openLabel: string;
  /** Précision lue par les lecteurs d'écran quand la page a plusieurs boutons « Ouvrir ». */
  openFor?: string;
  errors: Record<FileError, string>;
  /** Erreur dans le texte lui-même (après celle du fichier). */
  error?: string | undefined;
  rows: number;
  accept?: string;
  value: Source;
  onChange: (value: Source) => void;
  fieldRef?: { current: (HTMLInputElement & HTMLTextAreaElement) | null };
}

/** Texte à coller, ou fichier à ouvrir ou déposer (lu dans le navigateur, encodage reconnu). */
export default function TextSource({
  lang,
  id,
  fileId,
  label,
  placeholder,
  openLabel,
  openFor,
  errors,
  error,
  rows,
  accept,
  value,
  onChange,
  fieldRef,
}: Props) {
  const own = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const ref = fieldRef ?? own;
  const [over, setOver] = useState(false);
  const shown = useMemo(() => shownText(value), [value]);
  const cut = shown.length < value.text.length;
  // Au premier rendu, la zone n'est pas encore pilotée : sinon l'hydratation effacerait ce qui y est déjà collé
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const typed = ref.current?.value;
    if (typed) onChange({ ...EMPTY_SOURCE, text: typed });
    setReady(true);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = async (file: File | undefined) => {
    if (!file) return;
    const refuse = (code: FileError) => onChange({ ...value, error: code });
    if (file.size > MAX_BYTES) return refuse('size');
    try {
      const decoded = decodeText(new Uint8Array(await file.arrayBuffer()));
      if (!decoded) return refuse('binary');
      onChange({
        text: decoded.text.replace(/\r\n?/g, '\n'),
        file: { name: file.name, eol: eolOf(decoded.text), encoding: decoded.encoding },
        error: null,
      });
    } catch {
      refuse('read');
    }
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      class={cx('text-source', over && 'is-over')}
      onDragOver={(e) => {
        if (!e.dataTransfer?.types.includes('Files')) return; // un glisser de texte reste géré par la zone
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false);
        if (!e.dataTransfer?.files.length) return;
        e.preventDefault();
        void open(e.dataTransfer.files[0]);
      }}
    >
      <Field
        as="textarea"
        id={id}
        fieldRef={ref}
        label={label}
        rows={rows}
        class="mono"
        {...(ready && { value: shown })}
        readOnly={cut}
        hint={cut ? frSpaces(CUT_NOTE[lang]) : undefined}
        onInput={(e) => onChange({ ...EMPTY_SOURCE, text: e.currentTarget.value })}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="none"
        spellcheck={false}
        error={value.error ? errors[value.error] : error}
      />
      <div class="row-actions">
        <input
          id={fileId}
          type="file"
          {...(accept && { accept })}
          class="visually-hidden file-input"
          onChange={(e) => {
            void open(e.currentTarget.files?.[0]);
            e.currentTarget.value = '';
          }}
        />
        <label for={fileId} class="btn">
          <FolderOpen size={18} aria-hidden="true" /> {openLabel}
          {openFor && <span class="visually-hidden"> {openFor}</span>}
        </label>
        {value.file && <span class="tool-note breakall">{value.file.name}</span>}
      </div>
    </div>
  );
}
