/* Òkun — interações do site
   - menu e topo
   - revelações ao rolar
   - WhatsApp (com o número, a mensagem já vai escrita; sem ele, usa o link da bio)
   - vitrine e sacola a partir de data/produtos.json (catálogo vindo da Nuvemshop)
*/
document.documentElement.classList.add('js');

const CONFIG = {
  // WhatsApp da loja (o mesmo cadastrado na Nuvemshop), com DDI e DDD, só dígitos. Vazio = usa o link da bio.
  whatsapp: '5581995568546',
  whatsappLink: 'https://wa.me/message/UIL6KLCARMKXF1',
  produtos: 'data/produtos.json',
  // Fotos originais da loja: ao receber, salve em img/ e liste aqui (nome do espaço: arquivo).
  // Ex.: 'campanha-principal': 'campanha-principal.jpg'
  fotos: {
    // Enquanto as fotos de campanha não chegam, os espaços usam fotos reais das peças na Nuvemshop.
    'campanha-principal': 'https://dcdn-us.mitiendanube.com/stores/007/465/710/products/thi_0969-44e05c038a3168e08c17745575449914-1024-1024.jpg', // Canga feita de sal
    'colecao-duna': 'https://dcdn-us.mitiendanube.com/stores/007/465/710/products/da7a9b1b-82fc-40e7-bcde-35e0f512beb8-f4606137e782885c0917901069965146-1024-1024.jpg', // Calça Brisa
    'colecao-duna-detalhe': 'https://dcdn-us.mitiendanube.com/stores/007/465/710/products/whatsapp-image-2026-09-29-at-15-01-19-1-08ae2903634464730517907049234290-1024-1024.jpg', // Bonés impermeáveis
    'alma-praiana': 'https://dcdn-us.mitiendanube.com/stores/007/465/710/products/whatsapp-image-2026-09-29-at-12-30-47-5e239fd4152a1f231f17906970764628-1024-1024.jpg', // Canga Pernambucana
    'vermelho': 'https://dcdn-us.mitiendanube.com/stores/007/465/710/products/6228ed0c-7d16-4010-8403-907d1cf64f02-45b93668b1e6e418e317908841390650-1024-1024.jpg', // Short
    'vermelho-2': 'https://dcdn-us.mitiendanube.com/stores/007/465/710/products/whatsapp-image-2026-09-29-at-13-25-27-a5990e512162ab6d4517906992151838-1024-1024.jpg', // Short em brim
    'vermelho-3': 'https://dcdn-us.mitiendanube.com/stores/007/465/710/products/whatsapp-image-2026-09-29-at-11-37-00-30756ba2e6f50bd15617906931181142-1024-1024.jpg', // T-shirt Recifense
    'loja': 'https://dcdn-us.mitiendanube.com/stores/007/465/710/products/019f4704-8979-47a0-b891-ecafdb4a206f-90f67c3c5b6f44ff2017906929957053-1024-1024.jpg', // Short em brim listrado
  }
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/* ---------- WhatsApp ---------- */
function waHref(text) {
  if (CONFIG.whatsapp) return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text || '')}`;
  return CONFIG.whatsappLink;
}
$$('[data-wa]').forEach(a => { a.href = waHref(a.dataset.waText || 'Oi! Vim pelo site da Òkun.'); });

/* ---------- Topo e menu ---------- */
const bar = $('.bar'), nav = $('#nav'), menu = $('.menu');
// Topo: fica sólido depois da abertura; some ao descer e volta ao subir
let lastY = scrollY;
const onScroll = () => {
  const y = scrollY;
  bar.classList.toggle('solid', y > 60);
  if (y > 400 && y > lastY + 4 && !nav.classList.contains('open')) bar.classList.add('away');
  if (y < lastY - 4 || y <= 400) bar.classList.remove('away');
  lastY = y;
};
onScroll(); addEventListener('scroll', onScroll, { passive: true });

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  $('.menu-label', menu).textContent = open ? 'Fechar' : 'Menu';
  nav.classList.toggle('open', open);
  bar.classList.toggle('menu-open', open);
  document.body.style.overflow = open ? 'hidden' : '';
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
$$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

/* ---------- Revelações ---------- */
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); io.unobserve(e.target);
}), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
const watch = root => $$('[data-reveal], [data-reveal-img], .wave', root).forEach(el => io.observe(el));
watch(document);
requestAnimationFrame(() => setTimeout(() => {
  $('.hero-title').classList.add('in'); $('.hero-img').classList.add('in'); $('.hero-sig').classList.add('in');
}, 60));

/* ---------- Fotos: troca os espaços neutros pelas fotos quando existirem em img/ ---------- */
$$('[data-foto]').forEach(fig => {
  const arquivo = CONFIG.fotos[fig.dataset.foto];
  if (!arquivo) return;
  const img = new Image();
  img.alt = '';
  img.decoding = 'async';
  img.loading = fig.classList.contains('hero-img') ? 'eager' : 'lazy';
  // A foto entra na página já (imagem lazy fora da página nunca carrega) e só aparece quando chega
  img.style.opacity = '0';
  img.onload = () => { fig.querySelector('.ph-note')?.remove(); img.style.opacity = ''; };
  img.onerror = () => img.remove();
  fig.prepend(img);
  img.src = /^https?:/.test(arquivo) ? arquivo : `img/${arquivo}`;
});

/* ---------- Vitrine e sacola (catálogo da Nuvemshop, venda pelo WhatsApp) ---------- */
const vitrine = $('#vitrine');
const bag = []; // { nome, opcao, preco }
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Foto menor (640px, webp) para a vitrine; se não existir, usa a original
const foto = u => (u || '').replace(/-1024-1024\.(jpe?g|png)$/i, '-640-0.webp');
const SEM_OPCAO = /consultar modelos/i;
// Cores da loja → tom da bolinha. Cor com "com"/"e" vira bolinha dividida; estampa ganha listra.
const TONS = {
  'off': '#efe7d6', 'branco': '#fbfaf6', 'preto': '#1f1b18', 'marrom': '#6b4430', 'laranja': '#e2672b',
  'terracota': '#b5532f', 'telha': '#b4502f', 'bordo': '#6d1f2b', 'azul': '#2a5f96', 'azul marinho': '#1f2c4c',
  'azul bebê': '#bcd6ea', 'azul matinho': '#2f6f73', 'verde': '#3f7a45', 'verde musgo': '#5b6a37', 'verde escuro': '#2b3e2a',
  'verde pistache': '#b9cc8c', 'verde limão': '#c6dc4c', 'amarelo': '#f2b830', 'amarelo mostarda': '#d0a02a',
  'amarelo manteiga': '#f1dc93', 'amarelo claro': '#f4e7a3',
  'branca': '#fbfaf6', 'bege': '#d9c4a3', 'verm': '#c8362b', 'bordô': '#6d1f2b', 'caramelo': '#b0703a', 'vermelho': '#c8362b', 'vermelha': '#c8362b'
};
const tomDe = nome => {
  const n = nome.toLowerCase().trim();
  if (TONS[n]) return TONS[n];
  const k = Object.keys(TONS).sort((a, b) => b.length - a.length).find(t => n.startsWith(t));
  return k ? TONS[k] : null;
};
function bolinha(cor) {
  const n = cor.toLowerCase();
  if (n.startsWith('estampa')) {
    const base = /solar/.test(n) ? '#e9a23b' : /listrad/.test(n) ? '#c98f4a' : (tomDe(n.replace('estampa', '').trim()) || '#7d9a4c');
    return `repeating-linear-gradient(135deg, ${base} 0 4px, #f7f2e8 4px 7px)`;
  }
  const partes = n.split(/\s+com\s+|\s+e\s+/).map(tomDe).filter(Boolean);
  if (partes.length > 1) {
    const passo = 100 / partes.length;
    return `conic-gradient(${partes.map((t, i) => `${t} ${i * passo}% ${(i + 1) * passo}%`).join(', ')})`;
  }
  return partes[0] || tomDe(n) || '#c9bba6';
}

fetch(CONFIG.produtos, { cache: 'no-store' })
  .then(r => r.ok ? r.json() : [])
  .then(lista => { if (Array.isArray(lista) && lista.length) { renderVitrine(lista); ligarCategorias(lista); } })
  .catch(() => {});

function renderVitrine(lista) {
  vitrine.hidden = false;
  const cats = [...new Set(lista.flatMap(p => p.categorias || []))];
  const filtros = document.createElement('div');
  filtros.className = 'filtros';
  filtros.setAttribute('role', 'group');
  filtros.setAttribute('aria-label', 'Filtrar peças');
  filtros.innerHTML = ['Tudo', ...cats].map((c, i) => `<button type="button" class="filtro" data-cat="${i ? esc(c) : ''}" aria-pressed="${i === 0}">${esc(c)}</button>`).join('');
  vitrine.before(filtros);
  filtros.addEventListener('click', e => { const b = e.target.closest('.filtro'); if (b) filtrar(b.dataset.cat); });

  vitrine.innerHTML = lista.map((p, i) => {
    const vs = p.variantes.filter(v => !SEM_OPCAO.test(v.tamanho || ''));
    const cores = [...new Set(vs.map(v => v.cor).filter(Boolean))];
    const tamanhos = [...new Set(vs.map(v => v.tamanho).filter(Boolean))];
    const [f1, f2] = p.imagens || [];
    return `<article class="card" data-i="${i}" data-cats="${esc((p.categorias || []).join('|'))}" data-reveal>
      <div class="card-img${f2 ? ' has-2' : ''}">
        ${f1 ? `<img src="${esc(foto(f1))}" alt="${esc(p.nome)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${esc(f1)}'">` : ''}
        ${f2 ? `<img class="img-2" src="${esc(foto(f2))}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${esc(f2)}'">` : ''}
      </div>
      <p class="card-cat">${esc((p.categorias || [])[0] || '')}</p>
      <h3 class="card-name">${esc(p.nome)}</h3>
      <p class="card-price">${brl(p.preco)}</p>
      ${cores.length > 1 || (cores.length === 1 && tamanhos.length) ? `<div class="pick">
        <p class="pick-label">Cor <span class="pick-val" data-val="cor"></span></p>
        <div class="opts sw" role="group" aria-label="Cor">${cores.map(c => `<button class="opt swatch" type="button" data-cor="${esc(c)}" aria-pressed="false" title="${esc(c)}" aria-label="${esc(c)}" style="--tom:${bolinha(c)}"></button>`).join('')}</div>
      </div>` : ''}
      ${tamanhos.length ? `<div class="pick">
        <p class="pick-label">${tamanhos.every(t => /^(PP|P|M|G|GG|XG|\d{2})$/.test(t)) ? 'Tamanho' : 'Modelo'}</p>
        <div class="opts sz" role="group" aria-label="Tamanho">${tamanhos.map(t => `<button class="opt size" type="button" data-tam="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}</div>
      </div>` : ''}
      <p class="card-msg" aria-live="polite"></p>
      <div class="card-actions">
        <a class="card-wa" href="#" target="_blank" rel="noopener">Pedir no WhatsApp <span aria-hidden="true">↗</span></a>
        <button class="card-add" type="button">+ Sacola</button>
      </div>
    </article>`;
  }).join('');
  watch(vitrine);

  $$('.card', vitrine).forEach(card => {
    const p = lista[+card.dataset.i];
    const vs = p.variantes.filter(v => !SEM_OPCAO.test(v.tamanho || ''));
    const consultar = vs.length === 0; // bonés e óculos: modelos são combinados na conversa
    const sel = { cor: null, tam: null };
    const temCor = !!$('[data-cor]', card), temTam = !!$('[data-tam]', card);
    if (!temCor) sel.cor = vs.find(v => v.cor)?.cor || null; // cor única
    if (temCor && $$('[data-cor]', card).length === 1) sel.cor = $('[data-cor]', card).dataset.cor;
    const casa = v => (!sel.cor || v.cor === sel.cor) && (!sel.tam || v.tamanho === sel.tam);
    const estoque = (cor, tam) => vs.filter(v => (!cor || v.cor === cor) && (!tam || v.tamanho === tam)).reduce((s, v) => s + (v.estoque || 0), 0);
    const escolhido = () => vs.find(v => casa(v) && (v.estoque || 0) > 0);
    const opcao = () => [sel.cor, sel.tam].filter(Boolean).join(' · ');

    const refresh = () => {
      $$('[data-tam]', card).forEach(b => { b.disabled = estoque(sel.cor, b.dataset.tam) === 0; if (b.disabled && sel.tam === b.dataset.tam) sel.tam = null; });
      $$('[data-cor]', card).forEach(b => { b.disabled = estoque(b.dataset.cor, null) === 0; });
      $$('[data-cor]', card).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cor === sel.cor)));
      $$('[data-tam]', card).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tam === sel.tam)));
      const total = consultar ? 1 : estoque(null, null);
      const pronto = consultar || ((!temCor || sel.cor) && (!temTam || sel.tam) && estoque(sel.cor, sel.tam) > 0);
      const v = pronto && !consultar ? escolhido() : null;
      if (v && v.preco) $('.card-price', card).textContent = brl(v.preco);
      const msg = $('.card-msg', card);
      if (total === 0) msg.textContent = 'Esgotado no momento';
      else if (consultar) msg.textContent = 'Modelos combinados na conversa';
      else if (v && v.estoque === 1) msg.textContent = 'Última peça nessa opção';
      else msg.textContent = '';
      const val = $('[data-val="cor"]', card);
      if (val) val.textContent = sel.cor || '';
      card.classList.toggle('is-out', total === 0);
      $('.card-add', card).disabled = total === 0;
      card.dataset.pronto = pronto ? '1' : '';
      const texto = consultar
        ? `Oi! Vim pelo site da Òkun e quero ver os modelos disponíveis de: ${p.nome}.`
        : `Oi! Vim pelo site da Òkun e quero: ${p.nome}${opcao() ? ` (${opcao()})` : ''} · ${brl((v && v.preco) || p.preco)}. Tem disponível?`;
      $('.card-wa', card).href = waHref(texto);
    };
    card.addEventListener('click', e => {
      const b = e.target.closest('.opt'); if (!b) return;
      if (b.dataset.cor) sel.cor = sel.cor === b.dataset.cor ? null : b.dataset.cor;
      if (b.dataset.tam) sel.tam = sel.tam === b.dataset.tam ? null : b.dataset.tam;
      refresh();
    });
    $('.card-add', card).addEventListener('click', () => {
      if (!card.dataset.pronto) {
        // Falta escolher: avisa o que falta e destaca as opções, em vez de deixar o botão apagado
        const msg = $('.card-msg', card);
        msg.textContent = temCor && !sel.cor ? 'Escolha a cor para pôr na sacola' : 'Escolha o tamanho para pôr na sacola';
        const grupo = $(temCor && !sel.cor ? '[aria-label="Cor"]' : '[aria-label="Tamanho"]', card);
        grupo?.classList.remove('chamar'); void grupo?.offsetWidth; grupo?.classList.add('chamar');
        return;
      }
      const v = consultar ? null : escolhido();
      bag.push({ nome: p.nome, opcao: consultar ? 'ver modelos' : opcao(), preco: (v && v.preco) || p.preco });
      $('.card-msg', card).textContent = 'Na sacola';
      renderBag();
    });
    refresh();
  });
}

function filtrar(cat) {
  $$('.filtro').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
  $$('.card', vitrine).forEach(c => { c.hidden = !!cat && !c.dataset.cats.split('|').includes(cat); if (!c.hidden) c.classList.add('in'); });
}

/* Categorias do mosaico: mostram a foto real de uma peça e abrem a vitrine filtrada.
   Categoria sem peça na loja continua indo para o WhatsApp. */
function ligarCategorias(lista) {
  $$('.cat').forEach(li => {
    const a = $('a', li), nome = li.dataset.cat;
    // Algumas fotos da loja têm moldura ou texto: nesses quadros, escolhemos a peça da foto
    const preferida = { 'T-shirts': 'T-shirt Recifense' }[nome];
    const peca = (preferida && lista.find(p => p.nome === preferida && p.imagens?.length))
      || lista.find(p => (p.categorias || []).includes(nome) && p.imagens?.length);
    if (!peca) return;
    const fig = $('.cat-img', li);
    const img = new Image();
    img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    img.onerror = () => { img.onerror = null; img.src = peca.imagens[0]; };
    img.onload = () => { fig.querySelector('.ph-note')?.remove(); fig.classList.add('has-photo'); };
    img.src = foto(peca.imagens[0]);
    fig.prepend(img);
    a.removeAttribute('target'); a.removeAttribute('rel'); delete a.dataset.wa;
    a.href = '#vitrine';
    $('.cat-go', li).innerHTML = 'Ver peças <span aria-hidden="true">↓</span>';
    a.addEventListener('click', e => { e.preventDefault(); filtrar(nome); $('.filtros').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); });
  });
}

const bagEl = $('#bag'), bagBtn = $('#bagBtn'), bagPanel = $('#bagPanel');
bagBtn.addEventListener('click', () => {
  const open = bagPanel.hidden; bagPanel.hidden = !open; bagBtn.setAttribute('aria-expanded', String(open));
});
function bagText() {
  const linhas = bag.map(i => `· ${i.nome}${i.opcao ? ` · ${i.opcao}` : ''} · ${brl(i.preco)}`);
  const total = bag.reduce((s, i) => s + i.preco, 0);
  return `Oi! Vim pelo site da Òkun e quero fazer este pedido:\n${linhas.join('\n')}\nTotal: ${brl(total)}\n\nPode confirmar o estoque e o frete?`;
}
function renderBag() {
  bagEl.hidden = bag.length === 0;
  $('#bagCount').textContent = bag.length;
  $('#bagList').innerHTML = bag.map((i, n) => `<li><span>${esc(i.nome)}${i.opcao ? ` · ${esc(i.opcao)}` : ''}</span><button type="button" data-rm="${n}" aria-label="Tirar ${esc(i.nome)} da sacola">×</button></li>`).join('');
  $('#bagSend').href = waHref(bagText());
}
$('#bagList').addEventListener('click', e => {
  const b = e.target.closest('[data-rm]'); if (!b) return;
  bag.splice(+b.dataset.rm, 1); renderBag();
});
// Sem o número da loja, o link da bio não leva texto: o pedido vai copiado para colar na conversa.
$('#bagSend').addEventListener('click', () => {
  if (!CONFIG.whatsapp && navigator.clipboard) navigator.clipboard.writeText(bagText()).catch(() => {});
});
