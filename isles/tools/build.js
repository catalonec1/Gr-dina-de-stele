// Construiește isles/index.html din isles/src/*: node isles/tools/build.js
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const js = ['data.js', 'i18n.js', 'engine.js', 'audio.js', 'scene.js', 'ui.js'].map(f => '// ---- ' + f + ' ----\n' + src(f)).join('\n');
const out = src('shell.html').replace('/*CSS*/', () => src('style.css')).replace('/*JS*/', () => js);
fs.writeFileSync(path.join(__dirname, '..', 'index.html'), out);
console.log('isles/index.html', (out.length / 1024).toFixed(1) + ' KB');
