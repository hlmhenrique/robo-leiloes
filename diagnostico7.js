// Diagnóstico 7: descobre qual cabeçalho o Leilotech exige (x-trace-id parece ser uma assinatura) e guarda o código do site que o gera
const { chromium } = require('playwright');
const fs = require('fs');
const PASTA = 'diagnostico7';
fs.mkdirSync(PASTA, { recursive: true });
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const resumo = [];
const rnd = (n) => [...Array(n)].map(() => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ userAgent: UA });
  const page = await ctx.newPage();
  const pedidos = [];
  const scripts = [];
  page.on('request', (r) => { if (/go\/graphql/.test(r.url()) && r.method() === 'POST') pedidos.push({ url: r.url(), cabecalhos: r.headers(), corpo: r.postData() || '' }); });
  page.on('response', async (r) => {
    try {
      if (/\.js(\?|$)/.test(r.url()) && r.url().includes('arrematabem')) {
        const txt = await r.text();
        scripts.push({ url: r.url(), tamanho: txt.length, tem: /x-trace-id/i.test(txt) });
        if (/x-trace-id/i.test(txt)) fs.writeFileSync(`${PASTA}/js_${scripts.length}.js`, txt.slice(0, 400000));
      }
    } catch (e) {}
  });
  try { await page.goto('https://arrematabem.com.br/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await dormir(10000); } catch (e) { resumo.push('erro ao abrir: ' + String(e).slice(0, 120)); }
  resumo.push('scripts vistos: ' + scripts.length + ' | com x-trace-id: ' + scripts.filter((s) => s.tem).map((s) => s.url).join(', '));
  const home = pedidos.find((p) => /HomeBootstrap/.test(p.corpo));
  if (!home) { resumo.push('pedido HomeBootstrap não encontrado'); }
  else {
    const base = { ...home.cabecalhos }; delete base['content-length']; delete base.host;
    const testar = async (nome, h) => {
      try { const r = await fetch(home.url, { method: 'POST', headers: h, body: home.corpo }); resumo.push(`${nome}: ${r.status} ${(await r.text()).slice(0, 80).replace(/\s+/g, ' ')}`); }
      catch (e) { resumo.push(nome + ': erro ' + String(e).slice(0, 80)); }
    };
    await testar('V1 igual ao navegador', base);
    const semTrace = { ...base }; delete semTrace['x-trace-id'];
    await testar('V2 sem x-trace-id', semTrace);
    await testar('V3 x-trace-id aleatório (mesmo formato)', { ...base, 'x-trace-id': `${Date.now()}.${rnd(64)}` });
    const semSec = { ...base }; Object.keys(semSec).filter((k) => k.startsWith('sec-')).forEach((k) => delete semSec[k]);
    await testar('V4 sem cabeçalhos sec-ch-ua', semSec);
    await testar('V5 sem accept/x-requested-with', Object.fromEntries(Object.entries(base).filter(([k]) => !['accept', 'x-requested-with'].includes(k))));
    await testar('V6 igual ao navegador, depois de 60s', (await dormir(60000), base));
    fs.writeFileSync(PASTA + '/pedido.json', JSON.stringify({ cabecalhos: home.cabecalhos, corpo: home.corpo.slice(0, 300) }, null, 1));
  }
  await browser.close();
  fs.writeFileSync(PASTA + '/resumo.txt', resumo.join('\n'));
  console.log(resumo.join('\n'));
})();
