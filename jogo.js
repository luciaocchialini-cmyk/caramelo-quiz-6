/* Motor do Caramelo Quiz 6. Perguntas em perguntas.js, brincadeiras em brincadeiras.js. */
{
const $ = id => document.getElementById(id);
const TOTAL = PERGUNTAS.length;

/* ---------- Idioma ----------
   T`texto` devolve a versão em inglês (ingles.js) quando o jogo está em inglês. */
const ingles = () => mem.idioma === 'en';
const T = (s, ...v) => { const k = s.join('{}'); let n = 0; return (ingles() && EN.textos[k] || k).replace(/\{\}/g, () => v[n++]); };
const TELAS = ['menu', 'modos', 'como', 'creditos', 'jogo', 'fimjogo'];
const sorteia = l => l[Math.floor(Math.random() * l.length)];
const artes = t => t.split(' ').map(desenho).join('');
const NOMES = { get classico() { return T`Clássico`; }, get tranquilo() { return T`Tranquilo`; } };
const ROUPAS = [['oculos', 'gravata'], ['capa', 'mascara'], ['pirata', 'gravata'], ['capacete'], ['asas', 'laco'], ['fone', 'cachecol'], ['bone', 'oculos'], ['cartola', 'gravata'], ['capa', 'coroa']];

/* ---------- Progresso salvo ---------- */
let mem = { rec: { classico: 0, tranquilo: 0 }, tent: { classico: 0, tranquilo: 0 }, som: true, run: null, r1: 0, r2: 1 };
try { Object.assign(mem, JSON.parse(localStorage.getItem(EDICAO.id)) || {}); } catch {}
if (mem.v !== 1) { mem.v = 1; mem.run = null; } // aumente quando trocar as perguntas
if (mem.run && (!NOMES[mem.run.modo] || mem.run.i >= TOTAL)) mem.run = null; // partida de um modo que não existe mais
if (!mem.idioma) mem.idioma = /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en'; // primeira visita: idioma do aparelho
const salva = () => { try { localStorage.setItem(EDICAO.id, JSON.stringify(mem)); } catch {} };

/* ---------- Som ---------- */
let ac;
function toca(notas, tipo = 'triangle') {
  if (!mem.som) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    let t = ac.currentTime;
    for (const [de, ate, d] of notas) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + d);
      g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d;
    }
  } catch {}
}
const somCerto = () => toca([[523, 523, .08], [784, 784, .16]]);
const somErro = () => toca([[420, 130, .13], [380, 110, .2]], 'sawtooth'); // latido
const somTec = () => toca([[660, 760, .06]]);


/* ---------- Telas ---------- */
let relogios = [], teclado = null;
const limpa = () => { relogios.forEach(r => { clearTimeout(r); clearInterval(r); }); relogios = []; teclado = null; };
const depois = (f, ms) => relogios.push(setTimeout(f, ms));
const cada = (f, ms) => relogios.push(setInterval(f, ms));
addEventListener('keydown', e => teclado && teclado(e));
function tela(id) {
  limpa();
  TELAS.forEach(t => $(t).hidden = t !== id);
  scrollTo(0, 0);
  if (id === 'menu') {
    $('continuar').hidden = !mem.run;
    if (mem.run) $('continuar').textContent = T`Continuar na pergunta ${mem.run.i} (${NOMES[mem.run.modo]})`;
    vesteMenu();
  }
  if (id === 'modos') for (const [m, el] of [['classico', 'rc'], ['tranquilo', 'rt']])
    $(el).textContent = mem.tent[m] ? T`Recorde: ${mem.rec[m]} de ${TOTAL}. Tentativas: ${mem.tent[m]}.` : T`Ainda sem recorde.`;
}

/* ---------- Partida ---------- */
let preso = true, regra = null; // preso: ignora toques entre uma pergunta e outra; regra: toque especial da brincadeira
const palco = html => { $('palco').innerHTML = html; return $('palco'); };
const OSSO = c => `<svg viewBox="0 0 32 32" aria-hidden="true"><g transform="rotate(-40 16 16)" fill="${c ? '#d98c3b' : '#fff'}" stroke="#1d1714" stroke-width="2.4" stroke-linejoin="round"><path d="M9 13h14a4 4 0 1 1 5 3 4 4 0 1 1-5 3H9a4 4 0 1 1-5-3 4 4 0 1 1 5-3z"/></g></svg>`;
function comeca(modo) {
  mem.tent[modo]++;
  mem.run = { modo, i: 0, vidas: 3 };
  salva(); mostra();
}
const mundo = i => Math.max(0, Math.floor((i - 1) / 10));

function mostraVidas() {
  const r = mem.run;
  $('vidas').innerHTML = r.modo === 'classico' ? NOMES.classico : [1, 2, 3].map(n => OSSO(n <= r.vidas)).join('');
  $('vidas').setAttribute('aria-label', r.modo === 'classico' ? NOMES.classico : T`${r.vidas} vidas`);
}

function mostra() {
  const r = mem.run, p = PERGUNTAS[r.i];
  tela('jogo');
  preso = false; regra = null;
  palco(''); $('num').textContent = r.i;
  $('jogo').dataset.tipo = p.tipo || '';
  $('rua').textContent = (ingles() ? EN.partes : PARTES)[mundo(r.i)];
  $('mini').innerHTML = caramelo(ROUPAS[mem.r1]);
  $('prog').style.width = r.i / TOTAL * 100 + '%';
  $('fala').textContent = ''; mostraVidas();
  $('q').textContent = p.q;
  $('q').className = p.tipo ? 'jogada' : p.q.length > 95 ? 'longa' : '';
  if (p.chefe) $('q').insertAdjacentHTML('afterbegin', `<span class="cf">${desenho(p.chefe)}</span>`);
  $('rs').replaceChildren(...p.a.filter(x => x).map((txt, k) => {
    const b = document.createElement('button'); b.textContent = txt; b.onclick = () => responde(k, b); return b;
  }));
  if (p.arte) palco('<div class="arte"></div>').firstChild.innerHTML = artes(p.arte);
  if (p.painel) palco(`<div class="painel">${p.painel.map(l => `<div>${l.map(x => `<span>${x}</span>`).join('')}</div>`).join('')}</div>`);
  $('cron').hidden = true;
  if (p.seg) prazo(p.seg);
  if (p.tipo) regra = JOGOS[p.tipo](p, ferramentas) || null;
}

const botao = (txt, f, classe = '') => { const b = document.createElement('button'); b.className = classe; b.innerHTML = txt; b.onclick = () => { if (!preso) f(b); }; return b; };
const ferramentas = { palco, botao, T, toca, depois, cada, certo: () => certo(), errado, preso: () => preso, diz: t => $('fala').textContent = t, tecla: f => teclado = f,
  recomeca: (f, onde) => (onde || $('palco')).append(botao(T`Recomeçar`, () => { somTec(); f(); }, 'placa'))
};

/* Faixa vermelha que encolhe: acabou, errou */
function prazo(s) {
  const c = $('cron'), f = c.firstElementChild, t0 = performance.now();
  c.hidden = false; f.style.width = '100%';
  cada(() => {
    if (preso) return;
    const r = 1 - (performance.now() - t0) / 1000 / s;
    f.style.width = Math.max(0, r) * 100 + '%';
    if (r <= 0) errado(null, T`Acabou o tempo!`);
  }, 100);
}

function responde(k, b) {
  if (preso || regra && regra(k, b)) return;
  const p = PERGUNTAS[mem.run.i];
  if (k === p.c) certo(b); else errado(b, p.z[k]);
}

function certo(b) {
  if (preso) return;
  preso = true; limpa(); somCerto();
  if (b) b.classList.add('ok');
  $('fala').textContent = sorteia(ELOGIOS);
  const r = mem.run; r.i++; mem.rec[r.modo] = Math.max(mem.rec[r.modo], r.i);
  const acabou = r.i === TOTAL;
  if (acabou) mem.run = null;
  salva();
  depois(() => acabou ? final(r.modo, TOTAL) : mostra(), 850);
}

function errado(b, zoeira) {
  if (preso) return;
  preso = true; limpa(); somErro();
  const r = mem.run, morreu = r.modo === 'classico' || --r.vidas === 0;
  if (b) { b.classList.add('nao'); b.textContent = [T`Errou!`, T`Eu não!`, T`Ha, ha!`, T`Caiu!`][r.i % 4]; }
  $('fala').textContent = zoeira;
  if (morreu) mem.run = null;
  salva();
  if (morreu) return depois(() => final(r.modo, r.i, zoeira), 1100);
  mostraVidas();
  depois(mostra, 2400); // tempo de ler a piada e tentar de novo
}

/* ---------- Final na Lua: um jeito para cada modo ---------- */
const papel = () => [...Array(46)].map((_, i) => `<i class="papel" style="left:${(i * 37) % 100}%;background:${['#ffd21f', '#0b9a48', '#2563c9', '#e3342f', '#d98c3b'][i % 5]};animation-delay:${(i * 7 % 26) / 10}s;animation-duration:${2.2 + (i % 5) * .35}s"></i>`).join('');
function festa(fim, modo) {
  const f = $('festa'), rel = [], quando = (g, s) => rel.push(setTimeout(g, s * 1000)), par = modo === 'tranquilo';
  const acaba = () => { rel.forEach(clearTimeout); f.hidden = true; f.innerHTML = ''; fim(); };
  f.innerHTML = `<div class="ceu">${[...Array(16)].map((_, i) => `<i style="left:${i * 41 % 97}%;top:${i * 23 % 60}%">${desenho('estrela')}</i>`).join('')}</div><div class="cena"><b class="legenda"></b><i class="solo"></i><span class="pla">${desenho('planeta')}</span>
    <span class="fog">${desenho('foguete')}</span><div class="mau"><div class="normal">${desenho('gato')}</div><div class="ko">${desenho('gatotriste')}</div><span class="mini6">${desenho('coroa')}</span></div>
    <div class="cao"><div class="x1">${caramelo(['capacete'])}</div><div class="x2">${caramelo(['capa', 'gravata'])}</div><div class="x3">${caramelo(['capa', 'gravata', 'coroa'])}</div></div>
    <span class="cg">${desenho('coroa')}</span><b class="balao"></b><b class="gool"></b></div><button class="b" id="pular">${T`Pular`}</button>`;
  f.hidden = false; $('pular').onclick = acaba;
  const e = c => f.querySelector('.' + c), L = e('cena').clientWidth, H = f.clientHeight;
  const anima = (c, quadros, ini, dur, mais = {}) => e(c).animate(quadros.map(q => Array.isArray(q) ? { transform: `translate(${q[0] * L}px,${q[1] * L}px) ${q[2] || ''}`, ...q[3] } : q), { delay: ini * 1000, duration: dur * 1000, fill: 'forwards', easing: 'linear', ...mais });
  const diz = (s, t) => quando(() => { e('legenda').textContent = t; }, s);
  const fala = (s, t, ate, lado) => { quando(() => { const b = e('balao'); b.className = 'balao ' + lado; b.textContent = t; b.style.opacity = 1; }, s); quando(() => e('balao').style.opacity = 0, ate); };
  const troca = (a, b, s) => quando(() => { e(a).style.opacity = 0; e(b).style.opacity = 1; }, s);
  // 1. Dom Bigode exibido, com a coroa roubada
  diz(0, T`Enquanto isso, na Lua…`); anima('mau', [[0, 0], [0, -.03], [0, 0]], .4, .8, { iterations: 4 }); anima('cg', [[0, 0], [0, -.03], [0, 0]], .4, .8, { iterations: 4 });
  fala(.9, T`Aqui ninguém me acha!`, 3, 'gat');
  // 2. O foguete pousa e o caramelo sai flutuando
  anima('fog', [[-.1, -H / L * 1.1], [0, 0]], 3, 1.6, { easing: 'cubic-bezier(.2,.7,.3,1)' }); quando(() => { toca([[900, 120, 1.5]], 'sawtooth'); e('legenda').textContent = T`Foguete chegando!`; }, 3);
  anima('cao', [[-.2, .02, 'scale(.4)', { opacity: 0 }], [-.18, -.1, 'scale(.6) rotate(-20deg)', { opacity: 1 }], [-.06, -.32, 'rotate(15deg)', { opacity: 1 }], [0, 0, '', { opacity: 1 }]], 4.8, 1.7);
  fala(6.7, T`Au!`, 7.7, 'esq'); quando(somErro, 6.7);
  // 3. O cerco
  fala(7.9, T`Você venceu os 5 mundos?!`, 10, 'gat'); diz(8, '');
  quando(() => { e('normal').style.opacity = 0; e('ko').style.opacity = 1; }, 9.9);
  // 4. A coroa volta para casa
  const vai = () => { const a = e('cg').getBoundingClientRect(), b = e('cao').getBoundingClientRect(), dx = (b.left + b.width * .5 - a.left - a.width / 2) / L, dy = (b.top + b.height * .1 - a.top - a.height / 2) / L; anima('cg', [[0, 0], [dx * .4, dy - .3, 'rotate(-200deg)'], [dx, dy, 'rotate(-360deg)']], 0, 1.1); toca([[300, 1000, 1]]); };
  fala(10.2, T`Tá bom… pode pegar.`, 12, 'gat'); quando(vai, 11.8); troca('x1', 'x2', 11.6);
  quando(() => { e('cg').style.visibility = 'hidden'; e('x2').style.opacity = 0; e('x3').style.opacity = 1; toca([[784, 784, .1], [1046, 1046, .3]]); }, 12.95);
  if (par) { // Tranquilo: o caramelo divide
    diz(13.6, T`Mas o caramelo teve uma ideia…`); quando(() => { e('mini6').style.opacity = 1; e('normal').style.opacity = 1; e('ko').style.opacity = 0; toca([[600, 900, .25]]); }, 15); anima('mini6', [[-.3, -.2, 'rotate(-90deg)'], [0, 0]], 15, .5); fala(15.6, T`Para mim? Miau…`, 17.3, 'gat');
  } else { fala(13.4, T`E sem errar NENHUMA…`, 15.4, 'gat'); anima('mau', [[0, 0], [.03, 0], [-.03, 0], [0, 0]], 13.5, .3, { iterations: 5 }); }
  // 5. Festa
  const z = par ? 17.4 : 15.6;
  quando(() => { e('legenda').textContent = ''; e('gool').textContent = par ? T`DOIS REIS!` : T`REI DA GALÁXIA!`; f.insertAdjacentHTML('beforeend', papel()); toca([[523, 523, .1], [659, 659, .1], [784, 784, .1], [1046, 1046, .4]]); }, z);
  anima('gool', [{ opacity: 1, transform: 'scale(.1) rotate(-20deg)' }, { opacity: 1, transform: 'scale(1.15) rotate(5deg)' }, { opacity: 1, transform: 'rotate(-3deg)' }], z, .5);
  anima('cao', [[0, 0], [0, -.1], [0, 0]], z + .2, .6, { iterations: 6 }); if (par) anima('mau', [[0, 0], [0, -.1], [0, 0]], z + .4, .6, { iterations: 6 });
  quando(acaba, z + 4.4);
}

function final(modo, acertos, zoeira) {
  tela('fimjogo');
  const venceu = acertos === TOTAL;
  $('ft').textContent = venceu ? T`Você zerou!` : T`Errou!`;
  $('zoa').textContent = venceu ? (modo === 'tranquilo' ? T`O caramelo e o gato agora dividem a coroa. Será que dá certo?` : T`Zerou sem errar nenhuma! O caramelo é o único rei.`) : zoeira;
  $('placar').textContent = T`${NOMES[modo]}: ${acertos} de ${TOTAL} certas. Recorde: ${mem.rec[modo]}.`;
  $('titulo').textContent = TITULOS.filter(t => acertos >= t[0]).pop()[1];
  $('denovo').textContent = venceu ? T`Jogar de novo` : T`Voltar à pergunta 0`;
  $('denovo').onclick = () => comeca(modo);
  $('defesta').hidden = !venceu;
  $('defesta').onclick = () => festa(() => {}, modo);
  $('fimjogo').classList.toggle('venceu', venceu);
  $('foto').innerHTML = venceu ? caramelo(['capa', 'coroa', 'gravata']) + (modo === 'tranquilo' ? `<span class="par">${desenho('gato')}<i>${desenho('coroa')}</i></span>` : '') : caramelo(ROUPAS[mem.r1]);
  if (venceu) festa(() => toca([[523, 523, .14], [784, 784, .28], [1046, 1046, .5]]), modo);
}

/* ---------- Troca de idioma ---------- */
const PT = { perguntas: [...PERGUNTAS], titulos: TITULOS.map(t => [...t]), elogios: [...ELOGIOS] };
const fixos = []; // textos do index.html: [onde, original, como trocar]
{
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const x = w.currentNode, s = x.data.trim(); if (s && x.parentNode.tagName !== 'SCRIPT') fixos.push([s, v => x.data = x.data.replace(x.data.trim(), () => v)]); }
  for (const a of ['aria-label', 'alt']) document.querySelectorAll(`[${a}]`).forEach(e => e.getAttribute(a) && fixos.push([e.getAttribute(a), v => e.setAttribute(a, v)]));
}
function traduz() {
  const en = ingles();
  PERGUNTAS.splice(0, PERGUNTAS.length, ...PT.perguntas.map((p, i) => en ? { ...p, ...EN.perguntas[i] } : p));
  TITULOS.forEach((t, i) => t[1] = en ? EN.titulos[i] : PT.titulos[i][1]);
  ELOGIOS.splice(0, ELOGIOS.length, ...(en ? EN.elogios : PT.elogios));
  fixos.forEach(([s, poe]) => poe(en && EN.textos[s] || s));
  document.documentElement.lang = en ? 'en' : 'pt-BR';
  $('idioma').textContent = en ? 'Português' : 'English';
  $('idioma').lang = en ? 'pt-BR' : 'en';
}

/* ---------- Botões fixos ---------- */
$('ed').textContent = EDICAO.numero;

/* Os caramelos do menu trocam de roupa quando a gente toca */
const vesteMenu = () => { $('cao1').innerHTML = caramelo(ROUPAS[mem.r1]); $('cao2').innerHTML = caramelo(ROUPAS[mem.r2]); };
for (const [id, r] of [['cao1', 'r1'], ['cao2', 'r2']]) $(id).onclick = () => { mem[r] = (mem[r] + 1) % ROUPAS.length; salva(); vesteMenu(); toca([[420, 620, .08]]); $(id).firstChild.animate([{ transform: 'none' }, { transform: 'translateY(-7%)' }, { transform: 'none' }], 220); };
document.documentElement.style.setProperty('--cor', EDICAO.cor);
let trollou = false; // a primeira trollagem é no próprio menu
$('jogar').onclick = () => { if (trollou) { $('jogar').textContent = T`Começar`; return tela('modos'); } trollou = true; $('jogar').textContent = T`De novo!`; somTec(); };
$('bcomo').onclick = () => tela('como');
$('bcred').onclick = () => tela('creditos');
$('classico').onclick = () => comeca('classico');
$('tranquilo').onclick = () => comeca('tranquilo');
$('continuar').onclick = mostra;
$('pmenu').onclick = $('sair').onclick = () => tela('menu');
document.querySelectorAll('.volta').forEach(b => b.onclick = () => tela('menu'));
const mostraSom = () => $('som').textContent = mem.som ? T`Som: sim` : T`Som: não`;
$('som').onclick = () => { mem.som = !mem.som; salva(); mostraSom(); };
$('idioma').onclick = () => { mem.idioma = ingles() ? 'pt' : 'en'; salva(); traduz(); mostraSom(); tela('menu'); };
traduz(); mostraSom(); tela('menu');

// Endereço terminado em #festa mostra só a animação, sem contar como vitória
if (/^#festa/.test(location.hash)) festa(() => {}, location.hash === '#festa-tranquilo' ? 'tranquilo' : 'classico');

/* Funciona sem internet quando instalado pelo GitHub Pages */
if (location.hostname.endsWith('github.io') && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
