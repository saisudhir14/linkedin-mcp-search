import assert from 'node:assert/strict';
import { test } from 'node:test';

import { validateToolArgs } from '../src/validation.js';

test('accepts valid arguments', () => {
  validateToolArgs('search_jobs', { keywords: 'golang', jobType: ['full-time'], datePosted: 'past-week', limit: 100 });
  validateToolArgs('get_industries', {});
});

const invalidCases: [string, Record<string, unknown>, RegExp][] = [
  ['search_jobs', { datePosted: 'yesterday' }, /datePosted/],
  ['search_jobs', { jobType: 'full-time' }, /jobType must be array/],
  ['search_jobs', { limit: 0 }, /limit must be >= 1/],
  ['search_posts', {}, /required property 'keywords'/],
  ['no_such_tool', {}, /Unknown tool/],
];

for (const [tool, args, expected] of invalidCases) {
  test(`rejects ${tool} ${JSON.stringify(args)}`, () => {
    assert.throws(() => validateToolArgs(tool, args), expected);
  });
}
