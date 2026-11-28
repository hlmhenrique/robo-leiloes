// Robô coletor de leilões: lê as APIs abertas do Leilo e do Superbid
// e grava tudo em dados/itens.csv
const fs = require('fs');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- MARCAS E MODELOS ----------
const MARCAS = ['Mercedes-Benz', 'Mercedes Benz', 'Land Rover', 'Alfa Romeo', 'Royal Enfield', 'Harley Davidson', 'Harley-Davidson', 'Caoa Chery', 'Caoa-Chery', 'Rolls-Royce', 'Chevrolet', 'Volkswagen', 'Mitsubishi', 'Mercedes', 'Peugeot', 'Citroën', 'Citroen', 'Hyundai', 'Renault', 'Renalt', 'Renaut', 'Kawasaki', 'Triumph', 'Harley', 'Shineray', 'Jincheng', 'Haojian', 'Kasinski', 'Sundown', 'Avelloz', 'Ssangyong', 'Maserati', 'Chrysler', 'Porsche', 'Jaguar', 'Toyota', 'Suzuki', 'Yamaha', 'Nissan', 'Subaru', 'Troller', 'Agrale', 'Iveco', 'Scania', 'Volvo', 'Honda', 'Fiat', 'Ford', 'Jeep', 'Audi', 'Dafra', 'Lexus', 'Chery', 'Caoa', 'Lifan', 'Dodge', 'Mazda', 'Tesla', 'Ducati', 'Aprilia', 'Piaggio', 'Vespa', 'Effa', 'Mini', 'BMW', 'BYD', 'JAC', 'GWM', 'Kia', 'Ram', 'GM', 'VW', 'DAF', 'MAN', 'Volks'];
const ALIAS = { gm: 'Chevrolet', vw: 'Volkswagen', volks: 'Volkswagen', mercedes: 'Mercedes-Benz', 'mercedes benz': 'Mercedes-Benz', 'caoa-chery': 'Caoa Chery', 'caoa chery': 'Caoa Chery', chery: 'Caoa Chery', caoa: 'Caoa Chery', renalt: 'Renault', renaut: 'Renault', harley: 'Harley-Davidson', 'harley davidson': 'Harley-Davidson', citroen: 'Citroën', kia: 'Kia', bmw: 'BMW', byd: 'BYD', jac: 'JAC', gwm: 'GWM', daf: 'DAF', man: 'MAN' };
const MODELOS_POR_MARCA = {
  Volkswagen: ['gol', 'voyage', 'fox', 'polo', 'saveiro', 'parati', 'santana', 'kombi', 'golf', 'jetta', 'amarok', 'virtus', 'nivus', 'tcross', 't-cross', 'tiguan', 'passat', 'fusca', 'crossfox', 'spacefox', 'quantum', 'brasilia', 'taos', 'delivery', 'constellation'],
  Fiat: ['uno', 'palio', 'siena', 'strada', 'mobi', 'argo', 'toro', 'fiorino', 'doblo', 'punto', 'bravo', 'idea', 'linea', 'cronos', 'weekend', 'stilo', 'tempra', 'elba', 'fastback', 'pulse', 'ducato', 'freemont'],
  Chevrolet: ['onix', 'prisma', 'celta', 'corsa', 'classic', 'astra', 'vectra', 'cobalt', 'spin', 's10', 'tracker', 'montana', 'agile', 'meriva', 'zafira', 'kadett', 'opala', 'chevette', 'camaro', 'cruze', 'equinox', 'captiva', 'blazer', 'silverado', 'trailblazer', 'sonic', 'omega'],
  Ford: ['fiesta', 'ka', 'focus', 'fusion', 'ecosport', 'ranger', 'courier', 'escort', 'verona', 'belina', 'edge', 'territory', 'maverick', 'f-250', 'f250', 'cargo', 'transit', 'mustang'],
  Honda: ['civic', 'hrv', 'hr-v', 'crv', 'cr-v', 'accord', 'wrv', 'wr-v', 'cg', 'biz', 'bros', 'nxr', 'xre', 'pcx', 'cb', 'titan', 'xr', 'cbr', 'cbx', 'lead', 'elite', 'sh', 'nc'],
  Toyota: ['hilux', 'corolla', 'etios', 'yaris', 'sw4', 'camry', 'rav4', 'bandeirante', 'prius'],
  Renault: ['sandero', 'logan', 'duster', 'kwid', 'clio', 'megane', 'captur', 'fluence', 'master', 'symbol', 'oroch', 'kangoo', 'scenic'],
  Hyundai: ['hb20', 'hb20s', 'creta', 'tucson', 'ix35', 'i30', 'azera', 'santa', 'hr', 'veloster', 'elantra'],
  Nissan: ['kicks', 'versa', 'march', 'frontier', 'sentra', 'livina', 'tiida'],
  Peugeot: ['208', '207', '206', '307', '308', '408', '2008', '3008', 'partner', 'boxer', 'expert'],
  Citroën: ['c3', 'c4', 'c5', 'xsara', 'aircross', 'jumper', 'berlingo'],
  Jeep: ['renegade', 'compass', 'commander', 'wrangler', 'cherokee'],
  Yamaha: ['factor', 'fazer', 'ybr', 'xtz', 'lander', 'nmax', 'crypton', 'mt-03', 'mt-07', 'mt-09', 'tenere', 'xj6', 'fz25', 'fluo', 'neo'],
  Suzuki: ['intruder', 'gsx', 'burgman', 'yes', 'hayabusa', 'bandit', 'vstrom', 'v-strom']
};
const MODELO_PARA_MARCA = {};
for (const [marca, lista] of Object.entries(MODELOS_POR_MARCA)) for (const m of lista) if (!MODELO_PARA_MARCA[m]) MODELO_PARA_MARCA[m] = marca;

function limpar(s) {
  return String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#?\w+;/g, ' ').replace(/\s+/g, ' ').trim();
}
function bonitoMarca(m) {
  const t = limpar(m);
  if (!t) return '';
  if (ALIAS[t.toLowerCase()]) return ALIAS[t.toLowerCase()];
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
    const re = new RegExp('(?:^|[\\s/\\-\\\\])' + m.replace(/[-]/g, '\\-') + '(?:\\s*[/\\-\\\\]\\s*|\\s+)([A-Za-z0-9\\-\\.]+)', 'i');
    const x = t.match(re);
    if (x) return [bonitoMarca(m), bonitoModelo(x[1])];
  }
  // sem marca no título: tenta reconhecer pelo modelo (ex.: "GOL CL" -> Volkswagen)
  const palavras = t.toLowerCase().replace(/[^a-z0-9\- ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 8);
  for (const w of palavras) if (MODELO_PARA_MARCA[w]) return [MODELO_PARA_MARCA[w], bonitoModelo(w)];
  return ['', ''];
}
function anoDoTitulo(titulo) {
  const t = String(titulo || '');
  let m = t.match(/\b((?:19[5-9]|20[0-3])\d)\s*\/\s*((?:19[5-9]|20[0-3])\d)\b/);
  if (m) return Number(m[2]);
  m = t.match(/\b((?:19[5-9]|20[0-3])\d)\b/);
  return m ? Number(m[1]) : '';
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
function categoriaSuperbid(p) {
  const tipo = (p.productType && p.productType.description) || '';
  const sub = ((p.subCategory && p.subCategory.description) || '') + ' ' + ((p.subCategory && p.subCategory.category && p.subCategory.category.description) || '');
  if (/Carros/i.test(tipo)) return /moto|quadric|triciclo|scooter/i.test(sub) ? 'Motos' : 'Carros';
  if (/Caminh/i.test(tipo)) return 'Caminhões e Ônibus';
  if (/Im[oó]veis/i.test(tipo)) return 'Imóveis';
  return limpar(tipo);
}

// ---------- LEILO ----------
const TIPOS_LEILO = { Carros: 'Carros', Motos: 'Motos', Utilitarios: 'Utilitários' };
async function coletarLeilo(log) {
  const itens = [];
  for (const tipo of Object.keys(TIPOS_LEILO)) {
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
          fonte: 'Leilo',
          categoria: TIPOS_LEILO[tipo],
          ano: v.anoModelo || anoDoTitulo(x.nome)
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
async function paginarSuperbid(filtro, rotulo, log, itens) {
  let total = null;
  let achou = 0;
  for (let pagina = 1; pagina <= 150; pagina++) {
    const url = 'https://offer-query.superbid.net/offers/?filter=' + encodeURIComponent(filtro).replace(/%3A/g, ':') +
      `&locale=pt_BR&orderBy=endDate:asc&pageNumber=${pagina}&pageSize=100&portalId=[2,15]&requestOrigin=marketplace&searchType=opened&timeZoneId=UTC`;
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    if (!r.ok) { log.push(`Superbid ${rotulo} pág ${pagina}: HTTP ${r.status}`); break; }
    const d = await r.json();
    if (total === null) { total = d.total; log.push(`Superbid ${rotulo}: total informado ${d.total}`); }
    const ofertas = d.offers || [];
    for (const o of ofertas) {
      const st = o.offerStatus || {};
      if (st.closed || st.sold || st.removed || st.closedToBids) continue; // lote já encerrado
      if (o.endDateTime && o.endDateTime < Date.now()) continue; // prazo já passou
      const p = o.product || {};
      const loc = p.location || {};
      const [cidade, uf] = cidadeUF(loc.city);
      const categoria = categoriaSuperbid(p);
      const [marca, modelo] = categoria === 'Imóveis' ? ['', ''] : marcaModeloDoTitulo(p.shortDesc);
      itens.push({
        marca, modelo, estado: uf, cidade,
        data: String(o.endDate || '').slice(0, 10),
        imagem: p.thumbnailUrl || '',
        link: `https://www.superbid.net/oferta/${slug(p.shortDesc)}-${o.id}`,
        titulo: limpar(p.shortDesc),
        site: (o.store && o.store.name) || 'Superbid',
        valor: o.price || '',
        fonte: 'Superbid',
        categoria,
        ano: categoria === 'Imóveis' ? '' : anoDoTitulo(p.shortDesc)
      });
      achou++;
    }
    if (ofertas.length < 100) break;
    if (pagina === 150) log.push(`Superbid ${rotulo}: parou na página 150 (limite)`);
    await dormir(300);
  }
  return total;
}
async function coletarSuperbid(log) {
  const itens = [];
  await paginarSuperbid('product.productType.description:carros-motos', 'carros-motos', log, itens);
  await paginarSuperbid('product.productType.description:caminhoes-onibus', 'caminhoes-onibus', log, itens);
  let t = await paginarSuperbid('product.productType.description:imoveis', 'imoveis', log, itens);
  if (!t) await paginarSuperbid('product.productType.id:13', 'imoveis (por id)', log, itens);
  log.push(`Superbid: ${itens.length} itens`);
  return itens;
}

function csv(itens) {
  const cab = ['Marca', 'Modelo', 'Estado', 'Cidade', 'Data do leilão', 'Link da imagem', 'Original do Leilão', 'Título', 'Site', 'Valor', 'Fonte', 'Categoria', 'Ano'];
  const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""').replace(/[\r\n]+/g, ' ') + '"';
  const linhas = itens.map((i) => [i.marca, i.modelo, i.estado, i.cidade, i.data, i.imagem, i.link, i.titulo, i.site, i.valor, i.fonte, i.categoria, i.ano].map(esc).join(','));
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
  const porCat = {};
  todos.forEach((i) => { porCat[i.categoria] = (porCat[i.categoria] || 0) + 1; });
  fs.mkdirSync('dados', { recursive: true });
  fs.writeFileSync('dados/itens.csv', csv(todos));
  fs.writeFileSync('dados/resumo.txt', [`Atualizado em ${new Date().toISOString()}`, `Total: ${todos.length}`, `Por categoria: ${JSON.stringify(porCat)}`, ...log].join('\n'));
  console.log(log.join('\n'), '\nTotal', todos.length, porCat);
}
if (require.main === module) principal();
module.exports = { coletarLeilo, coletarSuperbid, marcaModeloDoTitulo, anoDoTitulo, csv };
