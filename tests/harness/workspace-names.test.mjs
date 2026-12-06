import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import config from '../../structure.config.mjs';

// structure.config.mjs 그래프는 package 이름으로 의존을 판정하므로 이름이 디렉터리와 어긋나면 검사가 빗나간다.
test('그래프의 workspace package 이름은 <scope>/<디렉터리>다', () => {
  for (const owner of Object.keys(config.graph)) {
    const { name } = JSON.parse(readFileSync(new URL(`../../${owner}/package.json`, import.meta.url), 'utf8'));
    assert.equal(name, `${config.scope}/${basename(owner)}`, owner);
  }
});
