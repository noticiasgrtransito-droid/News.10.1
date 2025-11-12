
/* Integrated fetch module from CONGRL_Noticias_v5 (adapted) */
const RSS_SOURCES = [
  {id:'g1', name:'G1 - Brasil', url:'https://g1.globo.com/rss/g1/'},
  {id:'agencia', name:'Agência Brasil', url:'https://agenciabrasil.ebc.com.br/rss.xml'},
  {id:'prf', name:'PRF - Notícias (gov.br)', url:'https://www.gov.br/prf/pt-br/ultimas-noticias.rss'},
  {id:'ccrriosp', name:'CCR RIO-SP', url:'https://www.grupoccr.com.br/pt/noticias/rss'},
  {id:'ecovias', name:'Ecovias', url:'https://www.ecovias.com.br/todas-noticias/?_format=rss'},
  {id:'arteris', name:'Arteris', url:'https://www.arteris.com.br/pt/noticias/rss'}
];

const KEYWORD_QUERIES = [
  'BR-101','BR-116','BR-381','BR-153','BR-050','BR-365','BR-493','acidente carga','roubo carga','furto carga','interdição rodovia','trânsito rodovia'
];

async function fetchRssJson(feedUrl){
  try{
    const resp = await fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(feedUrl));
    if(!resp.ok) throw new Error(resp.statusText);
    const j = await resp.json();
    return j;
  }catch(e){ console.warn('rss fetch error', feedUrl, e.message); return null; }
}

function googleNewsRssForQuery(q){
  return 'https://news.google.com/rss/search?q=' + encodeURIComponent(q) + '&hl=pt-BR&gl=BR&ceid=BR:pt-419';
}

function detectType(t){ t=(t||'').toLowerCase(); if(/acidente|capot|colis|colisão|colisao/i.test(t)) return 'Acidente'; if(/roubo|assalto|arrast/i.test(t)) return 'Roubo'; if(/furto/i.test(t)) return 'Furto'; if(/interdi|bloqueio|obra|manuten/i.test(t)) return 'Interdição'; if(/porto|navio|marítim|portu/i.test(t)) return 'Porto'; if(/sindic/i.test(t)) return 'Sindicato'; if(/internacional|foreign|overseas/i.test(t)) return 'Internacional'; return 'Outros'; }
function detectRoad(t){ const m=(t||'').match(/BR[-\s]?\d{1,4}|SP[-\s]?\d{1,3}|RODOANEL/i); return m? m[0].toUpperCase().replace(' ','-') : ''; }
function detectRegion(t){ t=(t||'').toLowerCase(); if(/s[oã]o paulo|sao paulo|minas gerais|rio de janeiro|espirito santo/i.test(t)) return 'Sudeste'; if(/paran[aá]|santa catarina|rio grande do sul/i.test(t)) return 'Sul'; if(/goias|mato grosso|distrito federal/i.test(t)) return 'Centro-Oeste'; if(/bahia|pernambuco|ceara|maranhao/i.test(t)) return 'Nordeste'; if(/acre|amazonas|roraima|rondonia/i.test(t)) return 'Norte'; return 'Outras'; }

async function fetchFeedsAll(){
  const collected = [];
  // fetch direct RSS sources
  for(const s of RSS_SOURCES){
    try{
      const j = await fetchRssJson(s.url);
      if(j && j.items){
        j.items.forEach(it=> collected.push({
          title: it.title || '(sem título)',
          link: it.link || it.guid || '',
          pubDate: it.pubDate || it.isoDate || '',
          source: s.name,
          snippet: (it.description || it.contentSnippet || '').replace(/<[^>]*>/g,'').slice(0,350)
        }));
      }
    }catch(e){ console.warn('source fail', s.url, e.message); }
  }
  // google news queries
  for(const q of KEYWORD_QUERIES){
    try{
      const url = googleNewsRssForQuery(q);
      const j = await fetchRssJson(url);
      if(j && j.items){
        j.items.forEach(it=> collected.push({
          title: it.title || '(sem título)',
          link: it.link || it.guid || '',
          pubDate: it.pubDate || it.isoDate || '',
          source: 'GoogleNews',
          snippet: (it.description || it.contentSnippet || '').replace(/<[^>]*>/g,'').slice(0,350)
        }));
      }
    }catch(e){ console.warn('google news fail', q, e.message); }
  }

  // normalize and dedupe by link/title
  const map = new Map();
  for(const it of collected){
    const key = (it.link || it.title).trim();
    if(!map.has(key)) map.set(key, it);
  }
  const items = Array.from(map.values()).map(it=>{
    it.type = detectType(it.title + ' ' + (it.snippet||''));
    it.road = it.road || detectRoad(it.title + ' ' + (it.snippet||''));
    it.region = it.region || detectRegion(it.title + ' ' + (it.snippet||''));
    return it;
  }).sort((a,b)=> (new Date(b.pubDate).getTime()||0)-(new Date(a.pubDate).getTime()||0));

  localStorage.setItem('congrl_cache', JSON.stringify({ items: items, fetched: new Date().toISOString() }));
  localStorage.setItem('congrl_used_sources', JSON.stringify(Array.from(new Set(items.map(i=>i.source||'local')))));
  return items;
}

/* Simple demo UI integration: will populate cache and print counts in console.
   Replace or expand with actual UI rendering (filters, map, CSV) */
(async function(){
  try{
    console.log('Fetching feeds (this may take a while)...');
    const items = await fetchFeedsAll();
    console.log('Total items fetched:', items.length);
    // Save to a file for inspection (only in this environment)
    try{ await fetch('/save_debug.json',{method:'POST',body:JSON.stringify({items:items.slice(0,200)})}); }catch(e){}
    // Put items in localStorage for the site to use
    localStorage.setItem('congrl_cache', JSON.stringify({ items: items, fetched: new Date().toISOString() }));
    alert('Busca concluída. Itens: ' + items.length + '. Agora atualize a página do site para carregar as notícias.');
  }catch(e){ console.error('fetchFeedsAll failed', e); alert('Erro ao buscar feeds: ' + e.message); }
})();
