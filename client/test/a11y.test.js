import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const CLIENT_ROOT = path.resolve(import.meta.dirname, '..');
const REPO_ROOT = path.resolve(CLIENT_ROOT, '..');

describe('NexusFlow Accessibility & CI Safeguards', () => {
  test('defines prefers-reduced-motion, focus-visible, and skip-link styles in index.css', () => {
    const css = fs.readFileSync(path.join(CLIENT_ROOT, 'src/index.css'), 'utf8');
    assert.match(css, /@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/i);
    assert.match(css, /:focus-visible\s*\{[\s\S]*?outline:\s*2px\s+solid/i);
    assert.match(css, /main\[tabindex="-1"\]:focus-visible\s*\{[\s\S]*?outline-offset:\s*-2px/i);
    assert.match(css, /\.skip-link:focus-visible/);
  });

  test('renders skip-to-content link and #main-content landmark in App.jsx', () => {
    const app = fs.readFileSync(path.join(CLIENT_ROOT, 'src/App.jsx'), 'utf8');
    assert.match(app, /href="#main-content"/);
    assert.match(app, /<main[^>]*\bid="main-content"/);
  });

  test('runs CI workflow on chore/* branch pushes', () => {
    const ci = fs.readFileSync(path.join(REPO_ROOT, '.github/workflows/ci.yml'), 'utf8');
    assert.match(ci, /push:\s*\r?\n\s*branches:\s*\[[^\]]*"chore\/\*"[^\]]*\]/);
  });
});
