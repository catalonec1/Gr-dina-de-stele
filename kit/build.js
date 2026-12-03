// Construiește <joc>/index.html din kit/ + <joc>/src/: node kit/build.js <joc>
const fs = require('fs'), path = require('path');
const game = process.argv[2]; if (!game) { console.error('folosire: node kit/build.js <joc>'); process.exit(1); }
const K = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const G = f => fs.readFileSync(path.join(__dirname, '..', game, 'src', f), 'utf8');
const parts = [['kit/i18n.js', K('i18n.js')], ['data.js', G('data.js')], ['i18n.js', G('i18n.js')], ['kit/meta.js', K('meta.js')], ['engine.js', G('engine.js')],
  ['kit/audio.js', K('audio.js')], ['scene.js', G('scene.js')], ['kit/ui.js', K('ui.js')], ['ui.js', G('ui.js')]];
const js = parts.map(([n, s]) => '// ---- ' + n + ' ----\n' + s).join('\n') + '\nboot();\n';
const css = K('style.css') + '\n' + G('style.css');
const out = G('shell.html').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
fs.writeFileSync(path.join(__dirname, '..', game, 'index.html'), out);
console.log(game + '/index.html', (out.length / 1024).toFixed(1) + ' KB');
