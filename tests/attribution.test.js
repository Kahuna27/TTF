/**
 * Node tests for first-party attribution helpers (no browser, no Formspree).
 * Run: node tests/attribution.test.js
 */
'use strict';

var path = require('path');
var assert = require('assert');

// Load attribution.js into this process (skips init when document is missing)
require(path.join(__dirname, '..', 'attribution.js'));

var api = global.TTFAttribution;
assert.ok(api, 'TTFAttribution should be exported on global');

var passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('ok - ' + name);
  } catch (err) {
    console.error('FAIL - ' + name);
    console.error(err && err.stack ? err.stack : err);
    process.exitCode = 1;
  }
}

test('parseQuery decodes gclid and utms', function () {
  var p = api.parseQuery('?gclid=test123&utm_source=google&utm_campaign=colorbond&utm_medium=cpc');
  assert.strictEqual(p.gclid, 'test123');
  assert.strictEqual(p.utm_source, 'google');
  assert.strictEqual(p.utm_campaign, 'colorbond');
  assert.strictEqual(p.utm_medium, 'cpc');
});

test('buildSourceLabel: Google Ads with campaign', function () {
  assert.strictEqual(
    api.buildSourceLabel({
      gclid: 'abc',
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: 'Colorbond'
    }),
    'Google Ads, Colorbond'
  );
});

test('buildSourceLabel: Google Ads from gclid alone', function () {
  assert.strictEqual(api.buildSourceLabel({ gclid: 'x' }), 'Google Ads');
});

test('buildSourceLabel: Organic Google via utm', function () {
  assert.strictEqual(
    api.buildSourceLabel({ utm_source: 'google', utm_medium: 'organic' }),
    'Organic Google'
  );
});

test('buildSourceLabel: Organic Google via referrer', function () {
  assert.strictEqual(
    api.buildSourceLabel({ referrer: 'https://www.google.com.au/search?q=fencing' }),
    'Organic Google'
  );
});

test('buildSourceLabel: Direct', function () {
  assert.strictEqual(api.buildSourceLabel({}), 'Direct');
});

test('buildSourceLabel: Referral domain', function () {
  assert.strictEqual(
    api.buildSourceLabel({ referrer: 'https://www.facebook.com/groups/123' }),
    'Referral: facebook.com'
  );
});

test('mergeAttribution first-touch landing and referrer', function () {
  var first = api.mergeAttribution(
    {},
    { gclid: 'test123', utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'colorbond' },
    'https://www.timbertopfencing.com.au/colorbond-fencing/?gclid=test123',
    'https://www.google.com/'
  );
  assert.strictEqual(first.gclid, 'test123');
  assert.strictEqual(first.utm_campaign, 'colorbond');
  assert.ok(first.landing_page.indexOf('/colorbond-fencing/') !== -1);
  assert.strictEqual(first.Source, 'Google Ads, colorbond');

  var navigated = api.mergeAttribution(
    first,
    {},
    'https://www.timbertopfencing.com.au/#contact',
    'https://www.timbertopfencing.com.au/colorbond-fencing/'
  );
  assert.strictEqual(navigated.gclid, 'test123', 'gclid persists across navigation');
  assert.strictEqual(navigated.landing_page, first.landing_page, 'landing_page is first-touch');
  assert.strictEqual(navigated.utm_campaign, 'colorbond');
  assert.strictEqual(navigated.Source, 'Google Ads, colorbond');
});

test('mergeAttribution updates click ids when a new gclid arrives', function () {
  var prev = {
    gclid: 'old',
    utm_source: 'google',
    utm_medium: 'cpc',
    utm_campaign: 'timber',
    landing_page: 'https://www.timbertopfencing.com.au/',
    referrer: 'https://www.google.com/'
  };
  var next = api.mergeAttribution(
    prev,
    { gclid: 'new456', utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'aluminium' },
    'https://www.timbertopfencing.com.au/aluminium-fencing/',
    ''
  );
  assert.strictEqual(next.gclid, 'new456');
  assert.strictEqual(next.utm_campaign, 'aluminium');
  assert.strictEqual(next.landing_page, prev.landing_page, 'landing_page stays first-touch');
  assert.strictEqual(next.Source, 'Google Ads, aluminium');
});

test('mergeAttribution ignores self-referrer', function () {
  var next = api.mergeAttribution({}, {}, 'https://www.timbertopfencing.com.au/', 'https://www.timbertopfencing.com.au/timber-fencing/');
  assert.ok(!next.referrer, 'same-site referrer should not be stored');
  assert.strictEqual(next.Source, 'Direct');
});

test('applyAttributionToForm injects Source and raw fields (mock DOM)', function () {
  // Minimal DOM stubs — do not call live Formspree
  function FakeInput() {
    this.type = '';
    this.name = '';
    this.value = '';
  }
  function FakeForm() {
    this.children = [];
    this.firstChild = null;
    this.querySelector = function (sel) {
      var nameMatch = /name="([^"]+)"/.exec(sel);
      if (!nameMatch) return null;
      var name = nameMatch[1];
      for (var i = 0; i < this.children.length; i++) {
        if (this.children[i].name === name) return this.children[i];
      }
      return null;
    };
    this.insertBefore = function (node) {
      this.children.unshift(node);
      this.firstChild = this.children[0];
      return node;
    };
  }

  var previousDocument = global.document;
  global.document = {
    createElement: function () {
      return new FakeInput();
    }
  };

  try {
    var form = new FakeForm();
    api.applyAttributionToForm(form, {
      gclid: 'test123',
      gbraid: '',
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: 'colorbond',
      landing_page: 'https://www.timbertopfencing.com.au/?gclid=test123',
      referrer: 'https://www.google.com/'
    });

    var byName = {};
    form.children.forEach(function (el) {
      byName[el.name] = el.value;
    });

    assert.strictEqual(byName.Source, 'Google Ads, colorbond');
    assert.strictEqual(byName.gclid, 'test123');
    assert.strictEqual(byName.utm_source, 'google');
    assert.strictEqual(byName.utm_campaign, 'colorbond');
    assert.ok(byName.landing_page);
    assert.ok(byName.referrer);
    assert.ok(!byName.gbraid, 'empty click ids should be omitted from the email');
  } finally {
    if (previousDocument === undefined) delete global.document;
    else global.document = previousDocument;
  }
});

if (!process.exitCode) {
  console.log('\n' + passed + ' tests passed');
}
