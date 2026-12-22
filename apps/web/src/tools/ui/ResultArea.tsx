import { useMemo } from 'preact/hooks';

/** Au-delà, le navigateur met des secondes à mettre en page une zone de texte : seul le début est affiché. */
const SHOWN_CHARS = 100_000;

/** Début d'un résultat, coupé en fin de ligne si possible. */
function head(text: string): string {
  if (text.length <= SHOWN_CHARS) return text;
  const end = text.lastIndexOf('\n', SHOWN_CHARS);
  return text.slice(0, end > 0 ? end : SHOWN_CHARS);
}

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
  const shown = useMemo(() => head(value), [value]);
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
