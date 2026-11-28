// Regenerate the standalone files from the matching Astro build output.
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const threeCdn = 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';
const bundledModule = /<script type="module" src="[^"]+"><\/script>/g;
const localAsset = /<(?:script|link|img)\b[^>]*\s(?:src|href)="(?!https?:|data:)[^"]+"/;

for (const slug of ['switchyard', 'living-patterns', 'knight-moves']) {
  const path = new URL('dist/codex/' + slug + '/index.html', root);
  let html = await readFile(path, 'utf8');

  if (slug === 'switchyard') {
    const modules = html.match(bundledModule) ?? [];
    if (modules.length !== 1) throw new Error('Expected one bundled Switchyard module. Run npm run build first.');
    const scene = await readFile(new URL('src/codex/switchyard/scene.js', root), 'utf8');
    const entry = "\nmountSwitchyard(document.querySelector('[data-switchyard]'), () => import(" + JSON.stringify(threeCdn) + "));\n";
    html = html.replace(modules[0], () => '<script type="module">\n' + scene.trimEnd() + entry + '</script>');
  }

  if (localAsset.test(html)) throw new Error('A local asset is still referenced in ' + slug);
  await writeFile(new URL(slug + '.html', import.meta.url), html);
}
