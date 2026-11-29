// Diagnóstico 4: para as plataformas mais comuns, baixa as páginas internas (listas de lotes) de alguns sites de exemplo
const fs = require('fs');
const PASTA = 'diagnostico4';
fs.mkdirSync(PASTA, { recursive: true });
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const PLATS = ['Suporte Leilões', 'Leilões BR', 'Biasi/Bidgo/Leilão Pro', 'Leilotech', 'Leilões Judiciais / Deonizia'];
const POR_PLAT = 3, PAGINAS = 10;
const slug = (s) => s.replace(/[^a-z0-9]+/gi, '_').slice(0, 70);

// lê o resultado do diagnóstico 3 (sites.csv)
function lerCsv(txt) {
  const linhas = []; let campo = '', linha = [], aspas = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (aspas) { if (c === '"' && txt[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') aspas = false; else campo += c; }
    else if (c === '"') aspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n') { linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
    else if (c !== '\r') campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  return linhas;
}
async function baixar(url) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
  try { const r = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: ctl.signal }); return { status: r.status, final: r.url, html: (await r.text()).slice(0, 150000) }; }
  catch (e) { return { status: 0, final: url, html: '', erro: String(e.message).slice(0, 60) }; }
  finally { clearTimeout(t); }
}
(async () => {
  const linhas = lerCsv(fs.readFileSync('diagnostico3/sites.csv', 'utf8')).slice(1);
  const resumo = [];
  for (const plat of PLATS) {
    const sites = linhas.filter((l) => l[2] === plat && l[1] === '200').slice(0, POR_PLAT);
    for (const s of sites) {
      const dom = s[0]; const base = 'https://' + dom;
      const home = await baixar(base);
      fs.writeFileSync(`${PASTA}/${slug(plat)}__${slug(dom)}__home.html`, home.html);
      const links = [...new Set([...home.html.matchAll(/href=["']([^"'#]+)["']/gi)].map((m) => m[1]))]
        .map((h) => { try { return new URL(h, home.final || base).href; } catch (e) { return ''; } })
        .filter((h) => h.startsWith(base) || h.includes(dom))
        .filter((h) => /lote|leilao|leiloes|veiculo|catalogo|agenda|evento|busca|pesquisa|auction|bem|imovel/i.test(h) && !/\.(css|js|png|jpg|svg|ico|pdf)(\?|$)/i.test(h));
      // evita páginas repetidas do mesmo "formato": no máximo 3 por modelo de endereço
      const modelo = (u) => u.replace(/\d+/g, 'N').replace(/\/[^\/]*$/, '/*');
      const cont = {}; const escolhidos = [];
      for (const u of links) { const k = modelo(u); cont[k] = (cont[k] || 0) + 1; if (cont[k] <= 2) escolhidos.push(u); if (escolhidos.length >= PAGINAS) break; }
      resumo.push(`${plat} | ${dom} | home ${home.status} | ${links.length} links internos | baixando ${escolhidos.length}`);
      let n = 0;
      for (const u of escolhidos) {
        const p = await baixar(u); n++;
        fs.writeFileSync(`${PASTA}/${slug(plat)}__${slug(dom)}__p${n}.html`, p.html);
        resumo.push(`    p${n} ${p.status} ${u}`);
      }
    }
  }
  fs.writeFileSync(PASTA + '/resumo.txt', resumo.join('\n'));
  console.log(resumo.join('\n'));
})();
