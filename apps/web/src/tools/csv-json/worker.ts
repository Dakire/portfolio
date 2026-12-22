// Conversion hors du fil principal : un export de plusieurs mégaoctets ne fige pas la page.
import {
  csvToJson,
  jsonToCsv,
  type Conversion,
  type CsvToJsonOptions,
  type Direction,
  type JsonToCsvOptions,
} from '@grichard/tools-core/csv';

export interface ConvertRequest {
  id: number;
  text: string;
  direction: Direction;
  csv: CsvToJsonOptions;
  json: JsonToCsvOptions;
}
export interface ConvertResponse {
  id: number;
  result: Conversion;
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<ConvertRequest>) => void) | null;
  postMessage: (message: ConvertResponse) => void;
};

scope.onmessage = ({ data }) => {
  const result =
    data.direction === 'csv-json'
      ? csvToJson(data.text, data.csv)
      : jsonToCsv(data.text, data.json);
  scope.postMessage({ id: data.id, result });
};
