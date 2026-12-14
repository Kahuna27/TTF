/**
 * Timbertop Fencing - First-party enquiry attribution
 * Captures gclid/UTMs/landing/referrer on first touch, persists across pages,
 * and injects hidden fields into quote forms so Formspree emails show source.
 * No third-party scripts; uses sessionStorage + a first-party gclid cookie (~90 days).
 */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'ttf_attribution';
  var GCLID_COOKIE = 'ttf_gclid';
  var GCLID_MAX_AGE_SEC = 90 * 24 * 60 * 60;

  var CLICK_IDS = ['gclid', 'gbraid', 'wbraid'];
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  var FIELD_KEYS = CLICK_IDS.concat(UTM_KEYS).concat(['landing_page', 'referrer']);

  function parseQuery(search) {
    var params = {};
    var raw = (search || '').replace(/^\?/, '');
    if (!raw) return params;
    raw.split('&').forEach(function (pair) {
      if (!pair) return;
      var parts = pair.split('=');
      var key = decodeURIComponent((parts[0] || '').replace(/\+/g, ' '));
      var value = decodeURIComponent((parts.slice(1).join('=') || '').replace(/\+/g, ' '));
      if (key) params[key] = value;
    });
    return params;
  }

  function readCookie(name) {
    var match = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)'));
    return match ? decodeURIComponent(match[1]) : '';
  }

  function writeCookie(name, value, maxAgeSec) {
    if (!value) return;
    var secure = typeof location !== 'undefined' && location.protocol === 'https:' ? '; Secure' : '';
    document.cookie =
      name +
      '=' +
      encodeURIComponent(value) +
      '; Max-Age=' +
      maxAgeSec +
      '; Path=/; SameSite=Lax' +
      secure;
  }

  function loadStored() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveStored(data) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      /* private mode / quota — still try cookie for gclid */
    }
  }

  function hostnameFromUrl(url) {
    if (!url) return '';
    try {
      return new URL(url, 'https://www.timbertopfencing.com.au').hostname.replace(/^www\./, '');
    } catch (e) {
      return '';
    }
  }

  function isOwnHost(host) {
    if (!host) return false;
    return (
      host === 'timbertopfencing.com.au' ||
      host === 'www.timbertopfencing.com.au' ||
      host.indexOf('timbertopfencing.com.au') !== -1 ||
      host.indexOf('onrender.com') !== -1 ||
      host === 'localhost' ||
      host === '127.0.0.1'
    );
  }

  /**
   * Build a short human-readable source line for the enquiry email.
   * Pure — safe to unit test.
   */
  function buildSourceLabel(attr) {
    attr = attr || {};
    var campaign = (attr.utm_campaign || '').trim();
    var source = (attr.utm_source || '').trim().toLowerCase();
    var medium = (attr.utm_medium || '').trim().toLowerCase();
    var hasAdsClick = !!(attr.gclid || attr.gbraid || attr.wbraid);
    var campaignSuffix = campaign ? ', ' + campaign : '';

    if (hasAdsClick || medium === 'cpc' || medium === 'ppc' || medium === 'paid' || medium === 'paidsearch') {
      if (source === 'google' || hasAdsClick || !source) {
        return 'Google Ads' + campaignSuffix;
      }
      return source.charAt(0).toUpperCase() + source.slice(1) + ' Ads' + campaignSuffix;
    }

    if (source === 'google' && (medium === 'organic' || medium === 'seo' || !medium)) {
      return 'Organic Google' + campaignSuffix;
    }

    if (source && medium) {
      var label = source.charAt(0).toUpperCase() + source.slice(1);
      if (medium === 'organic') return 'Organic ' + label + campaignSuffix;
      return label + ' / ' + medium + campaignSuffix;
    }

    if (source) {
      return source.charAt(0).toUpperCase() + source.slice(1) + campaignSuffix;
    }

    var refHost = hostnameFromUrl(attr.referrer);
    if (refHost && !isOwnHost(refHost)) {
      if (/(^|\.)google\./i.test(refHost) || refHost === 'google.com') {
        return 'Organic Google';
      }
      if (/(^|\.)bing\./i.test(refHost)) return 'Organic Bing';
      if (/(^|\.)yahoo\./i.test(refHost)) return 'Organic Yahoo';
      if (/(^|\.)duckduckgo\./i.test(refHost)) return 'Organic DuckDuckGo';
      return 'Referral: ' + refHost;
    }

    return 'Direct';
  }

  /**
   * Merge first-touch attribution with optional new URL params.
   * - landing_page + referrer: first touch only
   * - click IDs + UTMs: update when present in the current URL (new ad/campaign click)
   * Pure enough for tests when deps are injected via options.
   */
  function mergeAttribution(existing, urlParams, pageUrl, referrer) {
    var next = {};
    var prev = existing || {};
    var params = urlParams || {};
    var i;
    var key;

    for (i = 0; i < FIELD_KEYS.length; i++) {
      key = FIELD_KEYS[i];
      if (prev[key]) next[key] = prev[key];
    }

    var hasClickOrUtm = false;
    for (i = 0; i < CLICK_IDS.length; i++) {
      if (params[CLICK_IDS[i]]) {
        hasClickOrUtm = true;
        break;
      }
    }
    if (!hasClickOrUtm) {
      for (i = 0; i < UTM_KEYS.length; i++) {
        if (params[UTM_KEYS[i]]) {
          hasClickOrUtm = true;
          break;
        }
      }
    }

    if (hasClickOrUtm) {
      for (i = 0; i < CLICK_IDS.length; i++) {
        key = CLICK_IDS[i];
        if (params[key]) next[key] = params[key];
      }
      for (i = 0; i < UTM_KEYS.length; i++) {
        key = UTM_KEYS[i];
        if (params[key]) next[key] = params[key];
      }
    }

    if (!next.landing_page && pageUrl) {
      next.landing_page = pageUrl;
    }

    if (!next.referrer && referrer) {
      var refHost = hostnameFromUrl(referrer);
      if (refHost && !isOwnHost(refHost)) {
        next.referrer = referrer;
      }
    }

    next.Source = buildSourceLabel(next);
    return next;
  }

  function currentPageUrl() {
    try {
      return location.origin + location.pathname + location.search;
    } catch (e) {
      return '';
    }
  }

  function captureFromEnvironment() {
    var params = parseQuery(typeof location !== 'undefined' ? location.search : '');
    var stored = loadStored();
    var cookieGclid = typeof document !== 'undefined' ? readCookie(GCLID_COOKIE) : '';

    if (!stored.gclid && cookieGclid) {
      stored.gclid = cookieGclid;
    }

    var merged = mergeAttribution(stored, params, currentPageUrl(), typeof document !== 'undefined' ? document.referrer : '');
    saveStored(merged);

    if (merged.gclid) {
      writeCookie(GCLID_COOKIE, merged.gclid, GCLID_MAX_AGE_SEC);
    }

    return merged;
  }

  function ensureHiddenInput(form, name, value) {
    var input = form.querySelector('input[type="hidden"][name="' + name + '"]');
    if (!input) {
      input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      form.insertBefore(input, form.firstChild);
    }
    input.value = value == null ? '' : String(value);
    return input;
  }

  /**
   * Write attribution into a form as hidden fields (Formspree emails every named field).
   */
  function applyAttributionToForm(form, attr) {
    if (!form) return;
    attr = attr || loadStored();
    if (!attr.Source) {
      attr.Source = buildSourceLabel(attr);
    }

    ensureHiddenInput(form, 'Source', attr.Source || 'Direct');

    FIELD_KEYS.forEach(function (key) {
      var value = attr[key] || '';
      if (value) {
        ensureHiddenInput(form, key, value);
      } else {
        // Keep empty fields out of the email noise when unknown
        var existing = form.querySelector('input[type="hidden"][name="' + key + '"]');
        if (existing) existing.parentNode.removeChild(existing);
      }
    });
  }

  function applyToAllQuoteForms() {
    var attr = loadStored();
    if (!attr.Source) {
      attr = captureFromEnvironment();
    }
    var forms = document.querySelectorAll('form[action*="formspree.io"], form.contact-form');
    forms.forEach(function (form) {
      applyAttributionToForm(form, attr);
    });
  }

  function initAttribution() {
    captureFromEnvironment();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', applyToAllQuoteForms);
    } else {
      applyToAllQuoteForms();
    }
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    GCLID_COOKIE: GCLID_COOKIE,
    parseQuery: parseQuery,
    buildSourceLabel: buildSourceLabel,
    mergeAttribution: mergeAttribution,
    captureFromEnvironment: captureFromEnvironment,
    applyAttributionToForm: applyAttributionToForm,
    applyToAllQuoteForms: applyToAllQuoteForms,
    initAttribution: initAttribution
  };

  root.TTFAttribution = api;

  if (typeof document !== 'undefined') {
    initAttribution();
  }
})(typeof window !== 'undefined' ? window : typeof global !== 'undefined' ? global : this);
