/* verify.js — structural + accessibility verification for cyberpunk-resume-template
 *
 * Runs locally and in CI (.github/workflows/ci.yml). Zero dependencies (Node stdlib only).
 * Exit code 1 on any failure.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
let failures = 0;

const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

function fail(msg) {
  failures += 1;
  console.error('FAIL: ' + msg);
}
function pass(msg) {
  console.log('ok - ' + msg);
}

// ---------- 1. config.json ----------
let config;
try {
  config = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
  pass('config.json is valid JSON');
} catch (err) {
  fail('config.json is not valid JSON: ' + err.message);
  process.exit(1);
}

function has(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

const requiredConfigKeys = ['site', 'person', 'experience', 'skills', 'projects', 'contact'];
requiredConfigKeys.forEach(function (key) {
  if (has(config, key)) pass('config.json has key "' + key + '"');
  else fail('config.json missing required key "' + key + '"');
});

const personKeys = ['name', 'role', 'summary', 'email'];
personKeys.forEach(function (key) {
  if (has(config.person, key) && String(config.person[key]).trim()) {
    pass('config.person.' + key + ' is present');
  } else {
    fail('config.person.' + key + ' is missing or empty');
  }
});

['experience', 'skills', 'projects'].forEach(function (key) {
  if (Array.isArray(config[key]) && config[key].length > 0) {
    pass('config.' + key + ' has ' + config[key].length + ' item(s)');
  } else {
    fail('config.' + key + ' must be a non-empty array');
  }
});

// ---------- 2. index.html ----------
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const requiredIds = [
  'page-title', 'site-header', 'main-content', 'site-footer',
  'home', 'about', 'experience', 'skills', 'projects', 'contact',
  'hero-name', 'hero-role', 'hero-summary', 'hero-location', 'hero-contacts',
  'about-text', 'experience-items', 'skills-list', 'projects-list',
  'contact-note', 'contact-button', 'footer-year'
];
requiredIds.forEach(function (id) {
  if (html.indexOf('id="' + id + '"') !== -1) {
    pass('index.html has id="' + id + '"');
  } else {
    fail('index.html missing id="' + id + '"');
  }
});

if (html.indexOf('Skip to main content') !== -1) pass('skip-to-content link present');
else fail('skip-to-content link missing');

if (html.indexOf('aria-expanded') !== -1) pass('nav toggle has aria-expanded');
else fail('nav toggle missing aria-expanded');

if (html.indexOf('aria-controls') !== -1) pass('nav toggle has aria-controls');
else fail('nav toggle missing aria-controls');

if (app.indexOf('aria-current') !== -1) pass('scrollspy sets aria-current at runtime');
else fail('scrollspy missing aria-current');

// nav links must point to existing section ids
const navLinks = html.match(/<a href="#([a-zA-Z0-9_-]+)">/g) || [];
const navTargets = [];
navLinks.forEach(function (m) {
  navTargets.push(m.match(/<a href="#([a-zA-Z0-9_-]+)">/)[1]);
});
navTargets.forEach(function (target) {
  if (requiredIds.indexOf(target) !== -1) {
    pass('nav link targets existing section "#' + target + '"');
  } else {
    fail('nav link targets missing section "#' + target + '"');
  }
});

// semantic landmarks
['<header', '<nav', '<main', '<footer', '<section'].forEach(function (tag) {
  if (html.indexOf(tag) !== -1) pass('semantic element ' + tag + ' present in index.html');
  else fail('semantic element ' + tag + ' missing from index.html');
});
if (app.indexOf('<article') !== -1) pass('semantic element <article rendered by app.js at runtime');
else fail('app.js does not render <article> elements');

// ---------- 3. style.css ----------
const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');

// custom properties
const props = {};
css.replace(/--([\w-]+)\s*:\s*([^;}]+)/g, function (m, name, value) {
  props[name] = value.trim();
  return m;
});

function resolve(value) {
  const match = /^var\(--([\w-]+)\)$/.exec(value);
  return match ? resolve(props[match[1]]) : value;
}

function parseHex(value) {
  const m = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(value.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').join('');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16)
  };
}

function relativeLuminance(c) {
  const toLinear = function (channel) {
    channel = channel / 255;
    return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(c.r), g = toLinear(c.g), b = toLinear(c.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(c1, c2) {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

function checkContrast(name, fgName, bgName, threshold) {
  const fg = parseHex(resolve(props[fgName]));
  const bg = parseHex(resolve(props[bgName]));
  if (!fg || !bg) {
    fail('contrast check "' + name + '": could not parse colors (' + fgName + ', ' + bgName + ')');
    return;
  }
  const ratio = contrastRatio(fg, bg);
  const ok = ratio >= threshold;
  if (ok) pass('contrast ' + name + ': ' + ratio.toFixed(2) + ':1 (need ' + threshold + ':1)');
  else fail('contrast ' + name + ': ' + ratio.toFixed(2) + ':1 (need ' + threshold + ':1)');
}

checkContrast('body text on background', 'text', 'bg', 4.5);
checkContrast('accent text on background', 'accent', 'bg', 4.5);
checkContrast('muted text on background', 'text-muted', 'bg', 4.5);
checkContrast('button text on accent', 'bg', 'accent', 4.5); // #000 on #00f3ff
checkContrast('skip link text on magenta', 'bg', 'magenta', 4.5); // #000 on #ff00ff

if (css.indexOf('@media (max-width: 640px)') !== -1 || css.indexOf('@media (max-width:640px)') !== -1) {
  pass('mobile media query (@media max-width 640px) present');
} else {
  fail('mobile media query missing');
}

if (css.indexOf('prefers-reduced-motion') !== -1) pass('prefers-reduced-motion supported');
else fail('prefers-reduced-motion not supported');

if (css.indexOf('focus-visible') !== -1) pass('focus-visible focus styles present');
else fail('focus-visible focus styles missing');

// ---------- 4. app.js ----------
['fetch(CONFIG_URL)', 'IntersectionObserver', 'DOMContentLoaded', 'aria-expanded'].forEach(function (token) {
  if (app.indexOf(token) !== -1) pass('app.js uses ' + token);
  else fail('app.js missing ' + token);
});

// ---------- Summary ----------
console.log('\n' + (failures === 0 ? 'ALL CHECKS PASSED' : failures + ' CHECK(S) FAILED'));
process.exit(failures === 0 ? 0 : 1);
