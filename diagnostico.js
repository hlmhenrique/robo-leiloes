// Diagnóstico: abre sites que carregam por JavaScript e salva o que encontrar
const { chromium } = require('playwright');
const fs = require('fs');

const SITES = process.env.SITES_TESTE ? JSON.parse(process.env.SITES_TESTE) : [
  'https://leilo.com.br/leilao/carros/',
  'https://www.deonizialeiloes.com.br/leilao/index/veiculos',
  'https://www.hoppeleiloes.com.br/?searchType=opened&preOrderBy=orderByFirstOpenedOffers&pageNumber=1&pageSize=30&orderBy=endDate:asc',
  'https://www.melhorleiloes.com.br/buscador',
  'https://www.vipleiloes.com.br/',
  'https://www.canaldeleiloes.net/'
];

(async () => {
  fs.mkdirSync('diagnostico', { recursive: true });
  const browser = await chromium.launch();
  for (let i = 0; i < SITES.length; i++) {
    const url = SITES[i];
    const resumo = { url, status: null, titulo: '', chamadas_json: [], erro: '' };
    const page = await browser.newPage({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' });
    page.on('response', async (r) => {
      try {
        const tipo = r.headers()['content-type'] || '';
        if (tipo.includes('json')) {
          const corpo = await r.text();
          resumo.chamadas_json.push({ url: r.url(), status: r.status(), tamanho: corpo.length, inicio: corpo.slice(0, 1500) });
        }
      } catch (e) {}
    });
    try {
      const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
      resumo.status = resp ? resp.status() : null;
      await page.waitForTimeout(4000);
      resumo.titulo = await page.title();
      const html = await page.content();
      fs.writeFileSync(`diagnostico/site${i + 1}.html`, html.slice(0, 250000));
      resumo.links_de_lote = await page.$$eval('a[href]', as => as.map(a => a.href).filter(h => /lote|veiculo|carro|detalhe/i.test(h)).slice(0, 15));
    } catch (e) {
      resumo.erro = String(e).slice(0, 300);
    }
    fs.writeFileSync(`diagnostico/site${i + 1}.json`, JSON.stringify(resumo, null, 2));
    console.log(i + 1, url, resumo.status, resumo.chamadas_json.length, 'chamadas JSON', resumo.erro);
    await page.close();
  }
  await browser.close();
})();
