// Diagnóstico 5: (A) captura as chamadas internas (APIs) de cada plataforma; (B) testa se um navegador de verdade passa pelo Cloudflare
const { chromium } = require('playwright');
const fs = require('fs');
const PASTA = 'diagnostico5';
fs.mkdirSync(PASTA, { recursive: true });
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const IGNORAR = /sentry|hotjar|facebook|doubleclick|google|nr-data|clarity|rdstation|applicationinsights|cdn-cgi|stats\.|jivosite|whatsapp|analytics/i;
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const resumo = [];

async function capturar(browser, nome, url, espera) {
  const info = { nome, url, chamadas: [], erro: '' };
  const page = await browser.newPage({ userAgent: UA });
  let n = 0;
  page.on('response', async (r) => {
    try {
      const tipo = r.headers()['content-type'] || '';
      if (!/json|xml|text\/plain/.test(tipo) || IGNORAR.test(r.url())) return;
      const corpo = await r.text();
      const req = r.request();
      const item = { metodo: req.method(), url: r.url(), pedido: (req.postData() || '').slice(0, 1500), status: r.status(), tamanho: corpo.length };
      if (corpo.length > 200) { n++; item.arquivo = `${nome}_resp${n}.json`; fs.writeFileSync(`${PASTA}/${item.arquivo}`, corpo.slice(0, 300000)); }
      info.chamadas.push(item);
    } catch (e) {}
  });
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    await dormir(espera || 4000);
    fs.writeFileSync(`${PASTA}/${nome}.html`, (await page.content()).slice(0, 250000));
  } catch (e) { info.erro = String(e).slice(0, 200); }
  fs.writeFileSync(`${PASTA}/${nome}_resumo.json`, JSON.stringify(info, null, 2));
  resumo.push(`A) ${nome}: ${info.chamadas.length} chamadas internas ${info.erro}`);
  await page.close();
}

async function testarBloqueio(browser, dominio) {
  const page = await browser.newPage({ userAgent: UA });
  let titulo = '', status = '', erro = '';
  try {
    const r = await page.goto('https://' + dominio, { waitUntil: 'domcontentloaded', timeout: 45000 });
    status = r ? r.status() : '';
    await dormir(12000); // dá tempo para a verificação do Cloudflare terminar
    titulo = (await page.title()).slice(0, 70);
    const texto = ((await page.textContent('body').catch(() => '')) || '').slice(0, 3000);
    if (/leil|lote|veícul|imóve/i.test(texto) && !/just a moment|verify you are human|verificando/i.test(titulo + texto.slice(0, 300))) titulo = 'PASSOU | ' + titulo;
    else titulo = 'BLOQUEADO | ' + titulo;
  } catch (e) { erro = String(e).slice(0, 80); titulo = 'ERRO | ' + erro; }
  resumo.push(`B) ${dominio} | status ${status} | ${titulo}`);
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  // A) plataformas
  await capturar(browser, 'leilaopro_veiculos', 'https://www.bsbleiloes.com.br/leilao/lotes/veiculos');
  await capturar(browser, 'leilaopro_leilao', 'https://www.bsbleiloes.com.br/leilao/leilao-construtora-ceilandia-parte-2/lotes/card');
  await capturar(browser, 'suporte_home', 'https://melhorleiloes.com.br/');
  await capturar(browser, 'suporte_lote', 'https://buaizleiloes.com.br/eventos/leilao/663/casa-residencia-serra-es-banestes-banco-s-a/lote');
  await capturar(browser, 'leilotech_home', 'https://arrematabem.com.br/');
  await capturar(browser, 'leilotech_lote', 'https://arrematabem.com.br/lote/1332/itens-para-escritorio');
  await capturar(browser, 'deonizia_veiculos', 'https://deonizialeiloes.com.br/leilao/index/veiculos');
  // B) Cloudflare: 25 sites que deram erro 403 no diagnóstico 3
  try {
    const linhas = fs.readFileSync('diagnostico3/sites.csv', 'utf8').split('\n').slice(1);
    const bloqueados = linhas.filter((l) => /bloqueado/.test(l) && /,"403",/.test(l)).map((l) => l.split(',')[0].replace(/"/g, '')).filter(Boolean).slice(0, 25);
    for (const d of bloqueados) await testarBloqueio(browser, d);
  } catch (e) { resumo.push('B) erro ao ler lista: ' + e.message); }
  await browser.close();
  fs.writeFileSync(PASTA + '/resumo.txt', resumo.join('\n'));
  console.log(resumo.join('\n'));
})();
