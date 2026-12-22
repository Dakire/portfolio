// Conversion hors du fil principal : un export de plusieurs mégaoctets ne fige pas la page.
import {
  csvToJson,
  jsonToCsv,
  type CsvToJsonOptions,
  type Direction,
  type JsonToCsvOptions,
} from '@grichard/tools-core/csv';
import { serveWorker } from '../ui/serveWorker';

export interface ConvertRequest {
  text: string;
  direction: Direction;
  csv: CsvToJsonOptions;
  json: JsonToCsvOptions;
}

serveWorker(({ text, direction, csv, json }: ConvertRequest) =>
  direction === 'csv-json' ? csvToJson(text, csv) : jsonToCsv(text, json),
);
