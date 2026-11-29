const https = require('https');
const fs = require('fs');

function get(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          get(new URL(res.headers.location, url).href).then(resolve, reject);
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      })
      .on('error', reject);
  });
}

(async () => {
  const html = await get('https://ma7aly-erp.ai.studio/');
  const scripts = [...html.matchAll(/src="([^"]+\.js)"/g)].map((m) => m[1]);
  console.log('scripts', scripts);
  const main = scripts.find((s) => /index|main|assets/.test(s)) || scripts[scripts.length - 1];
  const url = main.startsWith('http') ? main : new URL(main, 'https://ma7aly-erp.ai.studio/').href;
  console.log('fetching', url);
  const js = await get(url);
  fs.writeFileSync('.tmp-aistudio.js', js);
  console.log('wrote', js.length);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
