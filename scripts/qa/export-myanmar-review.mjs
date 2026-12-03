/** Export interface copy for a fluent review; no account data or credentials. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { burmese } from '../../src/localization/my.ts';
import { mobileBurmese } from '../../src/localization/mobile-my.ts';
const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
const entries = Object.entries({ ...burmese, ...mobileBurmese }).sort(([a], [b]) => a.localeCompare(b));
mkdirSync('artifacts/v1-native', { recursive: true });
writeFileSync('artifacts/v1-native/myanmar-copy-review.csv', ['English,Myanmar,Review status', ...entries.map(([en, my]) => [en, my, 'Pending fluent review'].map(quote).join(','))].join('\n') + '\n');
console.log(`Exported ${entries.length} interface translations for review.`);
