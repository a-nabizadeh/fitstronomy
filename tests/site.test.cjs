const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('pricing cards, application labels and submitted amounts agree', () => {
  const home = read('index.html');
  const apply = read('apply.html');
  for (const [plan, eur, sek] of [
    ['workout-plan', 30, 330],
    ['plan-intro', 80, 850],
    ['online', 50, 550],
    ['in-person', 90, 990],
  ]) {
    const links = home.split('href="apply.html?plan=' + plan + '"');
    assert.equal(links.length, 3, plan);
    for (const before of links.slice(0, 2)) {
      // The first price in each card is the base rate, before any bundles.
      const card = before.slice(Math.max(before.lastIndexOf('<details'), before.lastIndexOf('class="pricing-preview-item')));
      assert.equal(card.match(/data-eur="([^"]+)"/)?.[1], '€' + eur, plan);
      assert.equal(card.match(/data-sek="([^"]+)"/)?.[1], sek + ' kr', plan);
      assert.ok(card.includes('>€' + eur + '</span>'));
    }
    const option = apply.split('\n').find(line => line.includes('data-plan="' + plan + '"'));
    assert.ok(option.includes(', ' + eur + ' euro '));
    assert.ok(option.includes(', €' + eur + ' '));
    assert.ok(option.includes(', ' + sek + ' kr '));
  }
});

test('both forms require an explicit successful response before resetting', async () => {
  const source = read('form-delivery.js');
  const deliver = (ok, body) => vm.runInNewContext(source + '\nsendCoachingForm("test", {})', {
    AbortController, setTimeout, clearTimeout,
    fetch: async () => ({ ok, json: async () => JSON.parse(body) }),
  });
  for (const body of ['{"success":false}', '{}', 'invalid', '{"success":"false"}']) {
    await assert.rejects(deliver(true, body));
  }
  await assert.rejects(deliver(false, '{"success":true}'));
  await deliver(true, '{"success":true}');
  for (const page of ['index.html', 'apply.html']) {
    assert.match(read(page), /form-delivery\.js[\s\S]+(?:contact|application)-form\.js/);
  }
  assert.ok(read('.cpanel.yml').includes('form-delivery.js'));
});

test('four-week packages show the correct totals in both currencies', () => {
  const home = read('index.html');
  for (const [plan, eight, twelve] of [
    ['online', [360, 3960], [510, 5610]],
    ['in-person', [640, 7040], [900, 9900]],
  ]) {
    const card = home.split('<details').slice(1).find(part => part.includes('apply.html?plan=' + plan + '"') && part.includes('pricing-card-body'));
    for (const [count, [eur, sek]] of [[8, eight], [12, twelve]]) {
      const row = card.split('\n').find(line => line.includes('<li>' + count + ' '));
      assert.ok(row.includes('data-eur="€' + eur + '"'));
      assert.ok(row.includes('data-sek="' + sek.toLocaleString('en-US') + ' kr"'));
      assert.ok(row.includes('>€' + eur + '</span>'));
    }
  }
});
