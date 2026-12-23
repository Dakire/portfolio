import type { CodeLanguage } from '@grichard/tools-core/code-language';

const SCRIPTS: readonly CodeLanguage[] = ['php', 'python', 'powershell'];
/** Usages : PER Coding Style (PHP), PEP 8 et Ruff (Python), PSScriptAnalyzer (PowerShell), Prettier (le reste). */
export const habits = (language: CodeLanguage) => ({
  indent: SCRIPTS.includes(language) ? (4 as const) : (2 as const),
  width: language === 'php' ? 120 : language === 'python' ? 88 : 80,
  singleQuote: language === 'php',
});
