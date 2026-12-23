// set:   npm run set-links -- <github-username> <portfolio-url>
// check: runs before publishing and stops if the links are still placeholders
import { readFileSync, writeFileSync } from 'node:fs';
const files = ['package.json', 'README.md', 'docs/index.html'], [, , mode, user, site] = process.argv;
if (mode === 'set') {
  if (!/^[\w-]+$/.test(user || '') || !/^https?:\/\/\S+$/.test(site || '')) { console.error('Usage: npm run set-links -- <github-username> <https://portfolio-url>'); process.exit(1); }
  for (const f of files) writeFileSync(f, readFileSync(f, 'utf8').replaceAll('YOUR_GITHUB_USERNAME', user).replaceAll('https://YOUR_PORTFOLIO_URL', site));
  console.log('Links updated in', files.join(', '));
} else {
  const left = files.filter((f) => /YOUR_(GITHUB_USERNAME|PORTFOLIO_URL)/.test(readFileSync(f, 'utf8')));
  if (left.length) { console.error(`Placeholder links remain in ${left.join(', ')}. Run: npm run set-links -- <github-username> <https://portfolio-url>`); process.exit(1); }
}
