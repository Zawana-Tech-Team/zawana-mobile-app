import assert from 'node:assert/strict';
import test from 'node:test';
import queryString, { parse, parseUrl, stringify, stringifyUrl } from '../src/compat/query-string.ts';

test('Router namespace adapter keeps named methods backed by the patched parser', () => {
 assert.equal(parse, queryString.parse);
 assert.equal(stringify, queryString.stringify);
 const value = stringify({ editId: 'court/one & two', profileCoachId: 'coach-1', notice: ['one', 'two'] }, { sort: false });
 const result = parse(value);
 assert.equal(result.editId, 'court/one & two');
 assert.equal(result.profileCoachId, 'coach-1');
 assert.deepEqual(result.notice, ['one', 'two']);
});

test('deep links retain their route, empty values and encoded user text', () => {
 const url = stringifyUrl({ url: 'zawana://book/dates', query: { editId: 'visit=1', empty: '', label: 'court & coaching' } });
 const parsed = parseUrl(url);
 assert.equal(parsed.url, 'zawana://book/dates');
 assert.equal(parsed.query.editId, 'visit=1');
 assert.equal(parsed.query.empty, '');
 assert.equal(parsed.query.label, 'court & coaching');
 assert.doesNotThrow(() => parse('notice=%E0%A4%A%25%25%25'));
});
