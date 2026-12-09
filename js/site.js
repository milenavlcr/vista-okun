/* Òkun — interações do site
   - menu e topo
   - revelações ao rolar
   - WhatsApp (com o número, a mensagem já vai escrita; sem ele, usa o link da bio)
   - vitrine e sacola a partir de data/produtos.json (catálogo vindo da Nuvemshop)
*/
document.documentElement.classList.add('js');

const CONFIG = {
  // Número da loja com DDI e DDD, só dígitos (ex.: 5581900000000). Vazio = usa o link da bio.
  whatsapp: '',
  whatsappLink: 'https://wa.me/message/UIL6KLCARMKXF1',
  produtos: 'data/produtos.json',
  // Fotos originais da loja: ao receber, salve em img/ e liste aqui (nome do espaço: arquivo).
  // Ex.: 'campanha-principal': 'campanha-principal.jpg'
  fotos: {}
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
  img.onload = () => { fig.querySelector('.ph-note')?.remove(); fig.prepend(img); };
  img.src = `img/${arquivo}`;
});

/* ---------- Vitrine e sacola ---------- */
const vitrine = $('#vitrine');
const bag = []; // { nome, cor, tamanho, preco }

fetch(CONFIG.produtos, { cache: 'no-store' })
  .then(r => r.ok ? r.json() : [])
  .then(lista => { if (Array.isArray(lista) && lista.length) renderVitrine(lista); })
  .catch(() => {});

function renderVitrine(lista) {
  vitrine.hidden = false;
  vitrine.innerHTML = lista.map((p, i) => {
    const cores = [...new Set(p.variantes.map(v => v.cor).filter(Boolean))];
    const tamanhos = [...new Set(p.variantes.map(v => v.tamanho).filter(Boolean))];
    return `<article class="card" data-i="${i}" data-reveal>
      <div class="card-img">${p.imagens?.[0] ? `<img src="${p.imagens[0]}" alt="${p.nome}" loading="lazy">` : ''}</div>
      <h3 class="card-name">${p.nome}</h3>
      <p class="card-price">${brl(p.preco)}</p>
      ${cores.length ? `<div class="opts" role="group" aria-label="Cor">${cores.map(c => `<button class="opt" type="button" data-cor="${c}" aria-pressed="false">${c}</button>`).join('')}</div>` : ''}
      ${tamanhos.length ? `<div class="opts" role="group" aria-label="Tamanho">${tamanhos.map(t => `<button class="opt" type="button" data-tam="${t}" aria-pressed="false">${t}</button>`).join('')}</div>` : ''}
      <button class="card-add" type="button" disabled>Adicionar à sacola</button>
      <p class="card-msg" aria-live="polite"></p>
    </article>`;
  }).join('');
  watch(vitrine);

  $$('.card', vitrine).forEach(card => {
    const p = lista[+card.dataset.i];
    const sel = { cor: null, tam: null };
    const temCor = p.variantes.some(v => v.cor), temTam = p.variantes.some(v => v.tamanho);
    const estoque = (cor, tam) => p.variantes.filter(v => (!cor || v.cor === cor) && (!tam || v.tamanho === tam)).reduce((s, v) => s + (v.estoque || 0), 0);

    const refresh = () => {
      $$('[data-tam]', card).forEach(b => { b.disabled = estoque(sel.cor, b.dataset.tam) === 0; if (b.disabled && sel.tam === b.dataset.tam) sel.tam = null; });
      $$('[data-cor]', card).forEach(b => { b.disabled = estoque(b.dataset.cor, null) === 0; });
      $$('[data-cor]', card).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cor === sel.cor)));
      $$('[data-tam]', card).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tam === sel.tam)));
      const pronto = (!temCor || sel.cor) && (!temTam || sel.tam) && estoque(sel.cor, sel.tam) > 0;
      $('.card-add', card).disabled = !pronto;
      $('.card-msg', card).textContent = estoque(null, null) === 0 ? 'Esgotado' : '';
    };
    card.addEventListener('click', e => {
      const b = e.target.closest('.opt'); if (!b) return;
      if (b.dataset.cor) sel.cor = sel.cor === b.dataset.cor ? null : b.dataset.cor;
      if (b.dataset.tam) sel.tam = sel.tam === b.dataset.tam ? null : b.dataset.tam;
      refresh();
    });
    $('.card-add', card).addEventListener('click', () => {
      bag.push({ nome: p.nome, cor: sel.cor, tamanho: sel.tam, preco: p.preco });
      $('.card-msg', card).textContent = 'Na sacola';
      renderBag();
    });
    refresh();
  });
}

const bagEl = $('#bag'), bagBtn = $('#bagBtn'), bagPanel = $('#bagPanel');
bagBtn.addEventListener('click', () => {
  const open = bagPanel.hidden; bagPanel.hidden = !open; bagBtn.setAttribute('aria-expanded', String(open));
});
function bagText() {
  const linhas = bag.map(i => `· ${i.nome}${i.cor ? ` · ${i.cor}` : ''}${i.tamanho ? ` · ${i.tamanho}` : ''} · ${brl(i.preco)}`);
  const total = bag.reduce((s, i) => s + i.preco, 0);
  return `Oi! Vim pelo site da Òkun e quero fazer este pedido:\n${linhas.join('\n')}\nTotal: ${brl(total)}\n\nPode confirmar o estoque e o frete?`;
}
function renderBag() {
  bagEl.hidden = bag.length === 0;
  $('#bagCount').textContent = bag.length;
  $('#bagList').innerHTML = bag.map((i, n) => `<li><span>${i.nome}${i.cor ? ` · ${i.cor}` : ''}${i.tamanho ? ` · ${i.tamanho}` : ''}</span><button type="button" data-rm="${n}" aria-label="Tirar ${i.nome} da sacola">×</button></li>`).join('');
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
