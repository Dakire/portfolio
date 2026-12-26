import { useEffect, useState } from 'preact/hooks';
import { SelectField } from '../ui/Field';

/** Fuseau du navigateur ; vide pendant le rendu statique (celui de la machine de build n'a pas de sens pour le visiteur). */
export function useZone(): [string, (zone: string) => void] {
  const [zone, setZone] = useState('');
  useEffect(() => setZone(new Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'), []);
  return [zone, setZone];
}

/** Choix d'un fuseau horaire parmi ceux que connaît le navigateur. */
export default function ZoneField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (zone: string) => void;
}) {
  const [zones, setZones] = useState<string[]>([]);
  useEffect(() => setZones(Intl.supportedValuesOf?.('timeZone') ?? []), []);
  const all = [...new Set([...(value ? [value] : []), 'UTC', ...zones])].sort();
  return (
    <SelectField id={id} label={label} value={value} onChange={onChange}>
      {all.map((zone) => (
        <option key={zone} value={zone}>
          {zone.replace(/_/g, ' ')}
        </option>
      ))}
    </SelectField>
  );
}
