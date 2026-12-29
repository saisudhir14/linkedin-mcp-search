import assert from 'node:assert/strict';
import { test } from 'node:test';

import { client } from '../src/http.js';
import { buildPublicJobUrl, estimatePostedDate, searchJobs } from '../src/jobs.js';

const PAGE_SIZE = 10;

const jobCard = (id: number) => `
  <div class="base-card" data-entity-urn="urn:li:jobPosting:${id}">
    <h3 class="base-search-card__title">Job ${id}</h3>
    <h4 class="base-search-card__subtitle">${id % 2 ? 'Acme' : 'Other'}</h4>
  </div>`;

/** Serve `total` jobs with IDs 1..total through the HTTP client, ten per page. */
function mockJobs(total: number): void {
  client.defaults.adapter = async config => {
    const start = Number(new URL(config.url!).searchParams.get('start') ?? 0);
    const count = Math.max(0, Math.min(PAGE_SIZE, total - start));
    const data = Array.from({ length: count }, (_, i) => jobCard(start + i + 1)).join('');
    return { data, status: 200, statusText: 'OK', headers: {}, config };
  };
}

async function collectAllIds(params: { limit: number; company?: string }): Promise<number[]> {
  const ids: number[] = [];
  let start: number | null = 0;
  while (start !== null) {
    const result = await searchJobs({ ...params, start });
    ids.push(...result.jobs.map(job => Number(job.id)));
    start = result.nextStart;
  }
  return ids;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

test('following nextStart returns every job once when the limit ends mid-page', async () => {
  mockJobs(33);
  assert.deepEqual(await collectAllIds({ limit: 25 }), range(33));
});

test('jobs left on a short final page are still reachable', async () => {
  mockJobs(8);
  assert.deepEqual(await collectAllIds({ limit: 5 }), range(8));
});

test('company filter keeps every matching job', async () => {
  mockJobs(25);
  assert.deepEqual(await collectAllIds({ limit: 7, company: 'Acme' }), range(25).filter(id => id % 2));
});

test('builds LinkedIn filter codes', () => {
  const { searchParams } = new URL(buildPublicJobUrl({
    keywords: 'golang', jobType: ['full-time', 'contract'], datePosted: 'past-hour', minSalary: '160k',
  }));
  assert.equal(searchParams.get('keywords'), 'golang');
  assert.equal(searchParams.get('f_JT'), 'F,C');
  assert.equal(searchParams.get('f_TPR'), 'r3600');
  assert.equal(searchParams.get('f_SB2'), '7');
});

test('estimates a posted date from relative text', () => {
  const now = new Date('2026-06-15T12:00:00Z');
  assert.equal(estimatePostedDate('2 weeks ago', now), '2026-06-01');
  assert.equal(estimatePostedDate('Just now', now), undefined);
});
