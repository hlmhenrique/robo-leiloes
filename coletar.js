// Robô coletor de leilões de veículos: lê as APIs abertas do Leilo e do Superbid
// e grava tudo em dados/itens.csv
const fs = require('fs');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const MARCAS = ['Mercedes-Benz', 'Mercedes Benz', 'Land Rover', 'Chevrolet', 'Volkswagen', 'Mitsubishi', 'Mercedes', 'Peugeot', 'Citroën', 'Citroen', 'Hyundai', 'Renault', 'Kawasaki', 'Triumph', 'Harley', 'Shineray', 'Porsche', 'Jaguar', 'Toyota', 'Suzuki', 'Yamaha', 'Nissan', 'Subaru', 'Troller', 'Agrale', 'Iveco', 'Scania', 'Volvo', 'Honda', 'Fiat', 'Ford', 'Jeep', 'Audi', 'Dafra', 'Lexus', 'Chery', 'Caoa', 'Mini', 'BMW', 'BYD', 'JAC', 'GWM', 'Kia', 'Ram', 'GM', 'VW', 'DAF', 'MAN'];
const APELIDOS = { VW: 'Volkswagen', GM: 'Chevrolet', 'Mercedes Benz': 'Mercedes-Benz', Citroen: 'Citroën' };

function limpar(s) {
  return String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#?\w+;/g, ' ').replace(/\s+/g, ' ').trim();
}
function bonitoMarca(m) {
  const t = limpar(m);
  if (!t) return '';
  const chave = Object.keys(APELIDOS).find((k) => k.toLowerCase() === t.toLowerCase());
  if (chave) return APELIDOS[chave];
  if (t.length <= 3) return t.toUpperCase();
  return t.split(/([\s-])/).map((p) => (p.length > 1 ? p[0].toUpperCase() + p.slice(1).toLowerCase() : p)).join('');
}
function bonitoModelo(m) {
  const t = limpar(m);
  if (!t) return '';
  return /[\d\-]/.test(t) ? t.toUpperCase() : t[0].toUpperCase() + t.slice(1).toLowerCase();
}
function marcaModeloDoTitulo(titulo) {
  const t = limpar(titulo);
  for (const m of MARCAS) {
    const re = new RegExp('(?:^|[\\s/\\-])' + m.replace(/[-]/g, '\\-') + '(?:\\s*[/\\-]\\s*|\\s+)([A-Za-z0-9\\-\\.]+)', 'i');
    const x = t.match(re);
    if (x) return [bonitoMarca(m), bonitoModelo(x[1])];
  }
  return ['', ''];
}
function slug(s) {
  return limpar(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}
function bonitaCidade(c) {
  const t = limpar(c);
  if (t !== t.toUpperCase()) return t;
  return t.toLowerCase().split(' ').map((p, i) => (i > 0 && ['de', 'da', 'do', 'dos', 'das', 'e'].includes(p) ? p : p.charAt(0).toUpperCase() + p.slice(1))).join(' ');
}
function cidadeUF(texto) {
  const m = limpar(texto).match(/^(.+?)\s*[-\/]\s*([A-Z]{2})$/);
  return m ? [bonitaCidade(m[1]), m[2]] : [bonitaCidade(texto), ''];
}

// ---------- LEILO ----------
async function coletarLeilo(log) {
  const itens = [];
  for (const tipo of ['Carros', 'Motos', 'Utilitarios']) {
    for (let from = 0; from < 20000; from += 36) {
      const corpo = {
        from, size: 36,
        requisicoesBusca: [{ campo: 'tipo', tipo: 'exata', label: 'Tipo', valor: tipo, range: { min: 0, max: 0 }, itensSelecionadosMultiplaEscolha: [], itensSelecionadosMarca: [] }],
        listaOrdenacao: [{ campo: 'dataFim', tipoCampo: 'long', tipoOrdenacao: 'asc' }]
      };
      const r = await fetch('https://api.leilo.com.br/v1/lote/busca-elastic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': UA, Origin: 'https://leilo.com.br', Referer: 'https://leilo.com.br/' },
        body: JSON.stringify(corpo)
      });
      if (!r.ok) { log.push(`Leilo ${tipo}: HTTP ${r.status}`); break; }
      const lista = await r.json();
      if (!Array.isArray(lista) || lista.length === 0) break;
      for (const x of lista) {
        if (x.tipoDocumento && x.tipoDocumento !== 'lote') continue;
        const v = x.veiculo || {};
        const loc = x.localizacao || {};
        let [marca, modelo] = [bonitoMarca(v.infocarMarca), bonitoModelo(String(v.infocarModelo || '').split(' ')[0])];
        if (!marca) [marca, modelo] = marcaModeloDoTitulo(x.nome);
        itens.push({
          marca, modelo, estado: loc.estado || '', cidade: bonitaCidade(loc.cidade),
          data: String(x.dataFim || '').slice(0, 10),
          imagem: (x.fotosUrls && x.fotosUrls[0]) || '',
          link: `https://leilo.com.br/lote/${x.id}/`,
          titulo: limpar(x.nome) + (v.anoModelo ? ` ${v.anoFabricacao || ''}/${v.anoModelo}` : ''),
          site: 'leilo.com.br',
          valor: x.valor && x.valor.minimo ? x.valor.minimo : '',
          fonte: 'Leilo'
        });
      }
      if (lista.length < 36) break;
      await dormir(300);
    }
  }
  log.push(`Leilo: ${itens.length} itens`);
  return itens;
}

// ---------- SUPERBID ----------
async function coletarSuperbid(log) {
  const itens = [];
  for (const categoria of ['carros-motos', 'caminhoes-onibus']) {
    let total = null;
    for (let pagina = 1; pagina <= 150; pagina++) {
      const url = 'https://offer-query.superbid.net/offers/?filter=' + encodeURIComponent('product.productType.description:' + categoria).replace(/%3A/g, ':') +
        `&locale=pt_BR&orderBy=endDate:asc&pageNumber=${pagina}&pageSize=100&portalId=[2,15]&requestOrigin=marketplace&searchType=opened&timeZoneId=UTC`;
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (!r.ok) { log.push(`Superbid ${categoria} pág ${pagina}: HTTP ${r.status}`); break; }
      const d = await r.json();
      if (total === null) { total = d.total; log.push(`Superbid ${categoria}: total informado ${d.total}`); }
      const ofertas = d.offers || [];
      for (const o of ofertas) {
                const st = o.offerStatus || {};
        if (st.closed || st.sold || st.removed || st.closedToBids) continue; // lote já encerrado
        if (o.endDateTime && o.endDateTime < Date.now()) continue; // prazo já passou
        const p = o.product || {};
        const loc = p.location || {};
        const [cidade, uf] = cidadeUF(loc.city);
        const [marca, modelo] = marcaModeloDoTitulo(p.shortDesc);
        itens.push({
          marca, modelo, estado: uf, cidade,
          data: String(o.endDate || '').slice(0, 10),
          imagem: p.thumbnailUrl || '',
          link: `https://www.superbid.net/oferta/${slug(p.shortDesc)}-${o.id}`,
          titulo: limpar(p.shortDesc),
          site: (o.store && o.store.name) || 'Superbid',
          valor: o.price || '',
          fonte: 'Superbid'
        });
      }
      if (ofertas.length < 100) break;
      await dormir(300);
    }
  }
  log.push(`Superbid: ${itens.length} itens`);
  return itens;
}

function csv(itens) {
  const cab = ['Marca', 'Modelo', 'Estado', 'Cidade', 'Data do leilão', 'Link da imagem', 'Original do Leilão', 'Título', 'Site', 'Valor', 'Fonte'];
  const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""').replace(/[\r\n]+/g, ' ') + '"';
  const linhas = itens.map((i) => [i.marca, i.modelo, i.estado, i.cidade, i.data, i.imagem, i.link, i.titulo, i.site, i.valor, i.fonte].map(esc).join(','));
  return [cab.map(esc).join(','), ...linhas].join('\n');
}

async function principal() {
  const log = [];
  let todos = [];
  for (const [nome, fn] of [['Leilo', coletarLeilo], ['Superbid', coletarSuperbid]]) {
    try { todos = todos.concat(await fn(log)); } catch (e) { log.push(`${nome}: ERRO ${String(e).slice(0, 200)}`); }
  }
  const vistos = new Set();
  todos = todos.filter((i) => i.link && !vistos.has(i.link) && vistos.add(i.link));
  fs.mkdirSync('dados', { recursive: true });
  fs.writeFileSync('dados/itens.csv', csv(todos));
  fs.writeFileSync('dados/resumo.txt', [`Atualizado em ${new Date().toISOString()}`, `Total: ${todos.length}`, ...log].join('\n'));
  console.log(log.join('\n'), '\nTotal', todos.length);
}
if (require.main === module) principal();
module.exports = { coletarLeilo, coletarSuperbid, marcaModeloDoTitulo, csv };
