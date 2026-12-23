// Mise en forme hors du fil principal : les analyseurs sont lourds, la page reste fluide.
import { serveWorker } from '../ui/serveWorker';
import { beautify } from './format';

serveWorker(beautify);
