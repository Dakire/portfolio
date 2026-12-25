import { useMemo } from 'preact/hooks';
import { startOf } from './longText';

const SHOWN_CHARS = 100_000;

/** Résultat en lecture seule ; `cutNote` prévient quand il est trop long pour être affiché en entier. */
export default function ResultArea({
  id,
  value,
  cutNote,
}: {
  id: string;
  value: string;
  cutNote: string;
}) {
  const shown = useMemo(() => startOf(value, SHOWN_CHARS), [value]);
  const cut = shown.length < value.length;
  return (
    <>
      <textarea
        id={id}
        readOnly
        rows={12}
        value={shown}
        class="mono"
        aria-describedby={cut ? `${id}-cut` : undefined}
      />
      {cut && (
        <p id={`${id}-cut`} class="tool-note">
          {cutNote}
        </p>
      )}
    </>
  );
}
