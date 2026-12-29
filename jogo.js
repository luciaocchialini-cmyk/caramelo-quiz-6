/* Motor do Caramelo Quiz 6. Perguntas em perguntas.js, brincadeiras em brincadeiras.js. */
{
const $ = id => document.getElementById(id);
const TOTAL = 51, SECRETA = 51; // a pergunta 51 é secreta: só para quem zera no Clássico ou no Pesadelo
const SITE = 'https://luciaocchialini-cmyk.github.io/caramelo-quiz-6/';

/* ---------- Idioma ----------
   T`texto` devolve a versão em inglês (ingles.js) quando o jogo está em inglês. */
const ingles = () => mem.idioma === 'en';
const T = (s, ...v) => { const k = s.join('{}'); let n = 0; return (ingles() && EN.textos[k] || k).replace(/\{\}/g, () => v[n++]); };
const TX = s => ingles() && EN.textos[s] || s; // para textos que vêm de listas
const TELAS = ['menu', 'modos', 'como', 'creditos', 'extras', 'roupas', 'medalhas', 'treino', 'dupla', 'criar', 'diploma', 'jogos', 'hq', 'jogo', 'fimjogo'];
const sorteia = l => l[Math.floor(Math.random() * l.length)];
const mistura = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; };
const artes = t => t.split(' ').map(desenho).join('');
const NOMES = { get classico() { return T`Clássico`; }, get tranquilo() { return T`Tranquilo`; }, get pesadelo() { return T`Pesadelo`; } };
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Progresso salvo ---------- */
const zero = () => ({ classico: 0, tranquilo: 0, pesadelo: 0 });
let mem = { rec: zero(), tent: zero(), tempo: zero(), venceu: zero(), som: true, musica: true, run: null, ossos: 5, erros: 0, dicas: {}, vistos: {}, med: {}, roupa: ['gravata'], dias: {}, maior: 0, seguidas: 0, apelido: '' };
try { Object.assign(mem, JSON.parse(localStorage.getItem(EDICAO.id)) || {}); } catch {}
if (mem.v !== 1) { mem.v = 1; mem.run = null; } // aumente quando trocar as perguntas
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


/* Uma musiquinha para cada mundo: [notas da melodia (0 = pausa), batida em ms, som] */
const MUSICAS = [
  [[60, 64, 67, 64, 65, 69, 67, 0, 60, 64, 67, 72, 71, 67, 64, 0], 260, 'triangle'],
  [[62, 63, 66, 67, 66, 63, 62, 0, 69, 70, 69, 66, 63, 66, 62, 0], 280, 'square'],
  [[57, 64, 69, 64, 55, 62, 67, 62, 53, 60, 65, 60, 55, 62, 67, 71], 330, 'sine'],
  [[45, 45, 48, 45, 51, 50, 48, 0, 45, 45, 48, 52, 51, 48, 44, 0], 210, 'sawtooth'],
  [[72, 0, 79, 76, 0, 84, 83, 79, 71, 0, 78, 74, 0, 83, 79, 76], 340, 'sine'],
];
let banda = null, tocando = -1;
function musica(k) {
  if (!mem.som || !mem.musica) k = -1;
  if (k === tocando) return;
  clearInterval(banda); tocando = k; if (k < 0) return;
  const [notas, ms, tipo] = MUSICAS[k]; let i = 0;
  banda = setInterval(() => {
    const n = notas[i++ % notas.length]; if (!n || document.hidden || !ac || ac.state !== 'running') return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = tipo; o.frequency.value = 440 * 2 ** ((n - 69) / 12);
    g.gain.setValueAtTime(tipo === 'sine' ? .05 : tipo === 'triangle' ? .045 : .014, t); g.gain.exponentialRampToValueAtTime(.0005, t + ms / 1000 * 1.3); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + ms / 1000 * 1.3);
  }, ms);
}

/* ---------- Telas ---------- */
let relogios = [], teclado = null, desde = 0;
const limpa = () => { relogios.forEach(r => { clearTimeout(r); clearInterval(r); }); relogios = []; teclado = null; $('gatao').innerHTML = ''; $('gatao').className = ''; };
const depois = (f, ms) => relogios.push(setTimeout(f, ms));
const cada = (f, ms) => relogios.push(setInterval(f, ms));
addEventListener('keydown', e => teclado && teclado(e));
/* Relógio do recorde: conta só enquanto a pergunta está aberta */
const marca = () => { if (desde && mem.run && atual && atual.run === mem.run) mem.run.ms = (mem.run.ms || 0) + performance.now() - desde; desde = 0; };
document.addEventListener('visibilitychange', () => { if (document.hidden) { marca(); salva(); } else if (!$('jogo').hidden) desde = performance.now(); });
const relogio = ms => { const s = Math.round(ms / 1000), h = Math.floor(s / 3600); return (h ? h + ':' : '') + String(Math.floor(s / 60) % 60).padStart(h ? 2 : 1, '0') + ':' + String(s % 60).padStart(2, '0'); };

function tela(id) {
  limpa(); marca();
  TELAS.forEach(t => $(t).hidden = t !== id);
  scrollTo(0, 0);
  if (id !== 'jogo') musica(-1);
  if (id === 'menu') {
    $('continuar').hidden = !mem.run;
    if (mem.run) $('continuar').textContent = T`Continuar na pergunta ${mem.run.i} (${NOMES[mem.run.modo]})`;
    vesteMenu();
  }
  if (id === 'modos') {
    for (const [m, el] of [['classico', 'rc'], ['tranquilo', 'rt'], ['pesadelo', 'rp']])
      $(el).textContent = mem.tent[m] ? T`Recorde: ${mem.rec[m]} de ${TOTAL}. Tentativas: ${mem.tent[m]}.` + (mem.tempo[m] ? ' ' + T`Melhor tempo: ${relogio(mem.tempo[m])}.` : '') : T`Ainda sem recorde.`;
    const abre = mem.venceu.classico || mem.venceu.tranquilo; $('pesadelo').disabled = !abre;
    if (!abre) $('rp').textContent = T`Trancado: zere o jogo em outro modo primeiro.`;
  }
  (ABRE[id] || (() => {}))();
}

/* ---------- Partida ----------
   atual = o que está na tela: { p, i, run } na aventura; { p, fim } no treino, no desafio do dia, a dois ou na pergunta de um amigo */
let preso = true, atual = null, regra = null;
const palco = html => { $('palco').innerHTML = html; return $('palco'); };
const OSSO = c => `<svg viewBox="0 0 32 32" aria-hidden="true"><g transform="rotate(-40 16 16)" fill="${c ? '#d98c3b' : '#fff'}" stroke="#1d1714" stroke-width="2.4" stroke-linejoin="round"><path d="M9 13h14a4 4 0 1 1 5 3 4 4 0 1 1-5 3H9a4 4 0 1 1-5-3 4 4 0 1 1 5-3z"/></g></svg>`;
function comeca(modo) {
  mem.tent[modo]++;
  let ordem = [...Array(TOTAL).keys()];
  if (modo === 'pesadelo') ordem = [[0, 10], [11, 20], [21, 30], [31, 40], [41, 50]].flatMap(([a, b]) => [...mistura(ordem.slice(a, b)), b]); // cada mundo embaralhado, com o chefão no fim
  mem.run = { modo, i: 0, vidas: 3, ordem, ms: 0, hq: -1 };
  salva(); segue();
}
const mundo = i => i > 50 ? 4 : Math.max(0, Math.floor((i - 1) / 10));

/* Antes da pergunta pode vir um quadrinho (mundo novo) ou a falsa vitória */
function segue() {
  const r = mem.run; if (!r) return tela('menu');
  if (r.i < TOTAL && r.hq < mundo(r.i)) { r.hq = mundo(r.i); salva(); return quadrinho(r.hq, segue); }
  if (r.i === 49 && !r.falsa) { r.falsa = 1; salva(); return falsaVitoria(); }
  const i = r.i === SECRETA ? SECRETA : r.ordem[r.i];
  mostra({ p: PERGUNTAS[i], i, run: r });
}
function quadrinho(k, fim) {
  tela('hq'); $('hqt').textContent = T`Mundo ${k + 1}` + ': ' + (ingles() ? EN.partes : PARTES)[k];
  $('quadros').innerHTML = HQ[k].map(([ds, leg]) => `<figure><div>${ds.map(([n, x, y, s]) => `<i style="left:${x - s / 2}%;top:${y - s / 2}%;width:${s}%">${n === 'a_cao' ? caramelo(mem.roupa) : desenho(n)}</i>`).join('')}</div><figcaption>${TX(leg)}</figcaption></figure>`).join('');
  $('hqvai').onclick = () => { toca([[400, 700, .1]]); fim(); };
}
function falsaVitoria() {
  const f = $('festa'); tela('jogo'); musica(-1); preso = true;
  f.innerHTML = `${papel()}<div class="falsa"><h2>${T`Você zerou!`}</h2>${caramelo(['coroa', 'capa'])}</div>`; f.hidden = false;
  toca([[523, 523, .1], [659, 659, .1], [784, 784, .1], [1046, 1046, .4]]);
  depois(() => { f.innerHTML = `<div class="falsa"><h2>${T`PEGADINHA!`}</h2><span>${desenho('gato')}</span><p>${T`Ainda faltam 2 perguntas. Miau, ha, ha!`}</p><button class="b grande">${T`Continuar`}</button></div>`; somErro(); f.querySelector('button').onclick = () => { f.hidden = true; f.innerHTML = ''; segue(); }; }, 3000);
}

function mostraVidas() {
  const r = atual.run;
  $('vidas').innerHTML = !r ? '' : r.modo !== 'tranquilo' ? NOMES[r.modo] : [1, 2, 3].map(n => OSSO(n <= r.vidas)).join('');
  if (r) $('vidas').setAttribute('aria-label', r.modo !== 'tranquilo' ? NOMES[r.modo] : T`${r.vidas} vidas`);
}
const pintaDica = () => { const p = atual.p; $('dica').hidden = !p.d || atual.semdica; $('dica').innerHTML = `${T`Dica`}${mem.dicas[atual.i] ? '' : ` (5${OSSO(1)})`}`; $('ossos').innerHTML = `${OSSO(1)}${mem.ossos}`; };

function mostra(a) {
  atual = a; const { p, run: r } = a;
  tela('jogo'); desde = performance.now();
  preso = false; regra = null;
  palco(''); $('rs').hidden = false;
  $('num').textContent = r ? r.i : a.rotulo; $('num').classList.toggle('rot', !r);
  $('jogo').dataset.tipo = p.tipo || ''; $('jogo').dataset.mundo = r ? mundo(r.i) : '';
  $('rua').textContent = r ? (r.i === SECRETA ? T`Secreta!` : (ingles() ? EN.partes : PARTES)[mundo(r.i)]) : a.nome || '';
  $('mini').innerHTML = caramelo(mem.roupa);
  $('prog').style.width = r ? Math.min(1, r.i / TOTAL) * 100 + '%' : '0';
  $('fala').textContent = ''; mostraVidas(); pintaDica();
  musica(r ? mundo(r.i) : a.i >= 0 ? mundo(a.i) : 0);
  $('q').textContent = p.q;
  $('q').className = p.tipo ? 'jogada' : p.q.length > 95 ? 'longa' : '';
  if (p.chefe) $('q').insertAdjacentHTML('afterbegin', `<span class="cf">${desenho(p.chefe)}</span>`);
  $('rs').replaceChildren(...p.a.filter(x => x).map((txt, k) => {
    const b = document.createElement('button'); b.textContent = txt; b.onclick = () => responde(k, b); return b;
  }));
  if (p.arte) palco('<div class="arte"></div>').firstChild.innerHTML = artes(p.arte);
  if (p.painel) palco(`<div class="painel">${p.painel.map(l => `<div>${l.map(x => `<span>${x}</span>`).join('')}</div>`).join('')}</div>`);
  $('cron').hidden = true;
  const seg = r && r.modo === 'pesadelo' ? Math.round((p.seg || (p.chefe ? 0 : 90)) * .6) : r ? p.seg : 0; // no treino não há pressa
  if (seg) prazo(seg);
  if (p.tipo) regra = JOGOS[p.tipo](p, ferramentas(p)) || null;
  if (r) atrapalha(p);
}

const botao = (txt, f, classe = '') => { const b = document.createElement('button'); b.className = classe; b.innerHTML = txt; b.onclick = () => { if (!preso) f(b); }; return b; };
const ferramentas = p => ({ palco, botao, T, toca, depois, cada, certo: () => certo(), errado, preso: () => preso, diz: t => $('fala').textContent = t, tecla: f => teclado = f,
  recomeca: (f, onde) => (onde || $('palco')).append(botao(T`Recomeçar`, () => { somTec(); f(); }, 'placa')),
  vence: t => { preso = true; limpa(); toca([[523, 523, .1], [784, 784, .1], [1046, 1046, .3]]); $('fala').textContent = t; const b = document.createElement('button'); b.className = 'placa vai'; b.textContent = T`Jogar de novo`; b.onclick = () => mostra(atual); $('palco').append(b); } });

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

/* Dom Bigode atrapalha de vez em quando, mas nunca faz ninguém errar */
function atrapalha(p) {
  if (['morse', 'invisivel', 'chinelos', 'gols', 'cerca'].includes(p.tipo) || Math.random() > .22 && !globalThis.TESTE_GATO) return;
  const g = $('gatao'), jeito = globalThis.TESTE_GATO || sorteia(p.tipo ? ['anda', 'luz'] : ['anda', 'luz', 'deita', 'deita']);
  depois(() => {
    if (preso) return; toca([[700, 500, .12], [600, 420, .18]]);
    if (jeito === 'deita') { const b = sorteia([...$('rs').children]); if (!b) return; const e = botao(`${desenho('gato')}<small>${T`Zzz… me tire daqui!`}</small>`, () => { e.remove(); toca([[800, 500, .15]]); }, 'dorme'); const r = b.getBoundingClientRect(); e.style.cssText = `left:${r.left + scrollX}px;top:${r.top + scrollY}px;width:${r.width}px;height:${r.height}px`; return g.append(e); }
    if (jeito === 'luz') { g.className = 'escuro'; g.innerHTML = `<b>${T`Quem apagou a luz? Miau!`}</b>`; return depois(() => { g.className = ''; g.innerHTML = ''; }, 2200); }
    g.innerHTML = `<span class="${calmo ? 'parado' : 'anda'}">${desenho('gato')}</span>`; depois(() => g.innerHTML = '', 5200);
  }, 4000 + Math.random() * 6000);
}

function ganha(id) { // medalha nova
  if (mem.med[id]) return; mem.med[id] = 1; salva();
  const m = MEDALHAS.find(x => x[0] === id), a = $('aviso'); a.innerHTML = `${desenho('medalha')}<span>${T`Medalha:`} ${TX(m[1])}</span>`; a.hidden = false; clearTimeout(a.t); a.t = setTimeout(() => a.hidden = true, 3200);
}

function responde(k, b) {
  if (preso || regra && regra(k, b)) return;
  if (k === atual.p.c) certo(b); else errado(b, atual.p.z[k]);
}

function certo(b) {
  if (preso) return;
  preso = true; marca(); limpa(); somCerto();
  if (b) b.classList.add('ok');
  $('fala').textContent = sorteia(ELOGIOS);
  const { p, i, run: r } = atual;
  if (!r) return depois(() => atual.fim(true), 1300);
  const chefe = p.chefe ? [10, 20, 30, 40, 50].indexOf(i) + 1 : 0;
  mem.vistos[i] = 1; mem.ossos += chefe ? 5 : 1; mem.seguidas++;
  if (mem.seguidas >= 10) ganha('dez');
  if (chefe) ganha('f' + chefe);
  if (i === SECRETA) { ganha('secreta'); mem.run = null; salva(); return depois(() => final(r, TOTAL), 1200); }
  r.i++; mem.rec[r.modo] = Math.max(mem.rec[r.modo], r.i); mem.maior = Math.max(mem.maior, r.i);
  if (r.i === TOTAL) {
    mem.venceu[r.modo]++; if (!mem.tempo[r.modo] || r.ms < mem.tempo[r.modo]) { mem.tempo[r.modo] = r.ms; r.novoTempo = 1; }
    ganha(r.modo); if (!r.dica) ganha('semdica');
    if (r.modo === 'tranquilo') mem.run = null;
  }
  salva();
  depois(() => r.i === TOTAL && r.modo === 'tranquilo' ? final(r, TOTAL) : segue(), chefe ? 1700 : 850);
}

function errado(b, zoeira) {
  if (preso) return;
  preso = true; marca(); limpa(); somErro();
  const { p, i, run: r } = atual;
  if (b) { b.classList.add('nao'); b.textContent = [T`Errou!`, T`Eu não!`, T`Ha, ha!`, T`Caiu!`][(i || 0) % 4]; }
  $('fala').textContent = zoeira;
  if (!r) return depois(() => atual.fim(false), 2400);
  if (i === SECRETA) { mem.run = null; salva(); return depois(() => final(r, TOTAL), 2400); } // na secreta, errar não tira a vitória
  mem.erros++; mem.seguidas = 0;
  const morreu = r.modo !== 'tranquilo' || --r.vidas === 0;
  if (morreu) mem.run = null;
  salva();
  if (morreu) return depois(() => final(r, r.i, zoeira), 1100);
  mostraVidas();
  depois(segue, 2400); // tempo de ler a piada e tentar de novo
}

$('dica').onclick = () => {
  if (preso) return; const i = atual.i;
  if (!mem.dicas[i]) { if (mem.ossos < 5) return $('fala').textContent = T`Faltam ossos! Cada acerto dá 1, e chefão dá 5.`; mem.ossos -= 5; mem.dicas[i] = 1; toca([[500, 800, .15]]); }
  if (atual.run) atual.run.dica = 1; salva(); pintaDica(); $('dicona').hidden = false; $('dicat').textContent = atual.p.d;
};
$('dicaok').onclick = () => $('dicona').hidden = true;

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

function final(r, acertos, zoeira) {
  const modo = r.modo; atual = null; tela('fimjogo');
  const venceu = acertos === TOTAL;
  $('ft').textContent = venceu ? T`Você zerou!` : T`Errou!`;
  $('zoa').textContent = venceu ? (modo === 'tranquilo' ? T`O caramelo e o gato agora dividem a coroa. Será que dá certo?` : modo === 'pesadelo' ? T`Você zerou o PESADELO. Dom Bigode pediu seu autógrafo!` : T`Zerou sem errar nenhuma! O caramelo é o único rei.`) : zoeira;
  $('mia').textContent = venceu ? '' : T`Dom Bigode:` + ' “' + PROVOCA[Math.min(PROVOCA.length - 1, Math.floor(mem.erros / 2))] + '”';
  $('placar').textContent = T`${NOMES[modo]}: ${acertos} de ${TOTAL} certas. Recorde: ${mem.rec[modo]}.` + (venceu ? ' ' + T`Tempo: ${relogio(r.ms)}.` + (r.novoTempo ? ' ' + T`Novo recorde!` : '') : '');
  $('titulo').textContent = TITULOS.filter(t => acertos >= t[0]).pop()[1];
  $('denovo').textContent = venceu ? T`Jogar de novo` : T`Voltar à pergunta 0`;
  $('denovo').onclick = () => comeca(modo);
  $('defesta').hidden = $('verdip').hidden = !venceu;
  $('defesta').onclick = () => festa(() => {}, modo);
  $('fimjogo').classList.toggle('venceu', venceu);
  $('foto').innerHTML = venceu ? caramelo(['capa', 'coroa', 'gravata']) + (modo === 'tranquilo' ? `<span class="par">${desenho('gato')}<i>${desenho('coroa')}</i></span>` : '') : desenho('gato');
  if (venceu) festa(() => toca([[523, 523, .14], [784, 784, .28], [1046, 1046, .5]]), modo);
}

/* ---------- Guarda-roupa ---------- [peça, lugar do corpo, condição, como ganhar] */
const PECAS = [['gravata', 'pescoco', () => 1], ['bone', 'cabeca', () => 1], ['laco', 'orelha', () => 1], ['cachecol', 'pescoco', () => 1],
  ['oculos', 'rosto', () => mem.med.f1, 'Vença o Seu Zé'], ['fone', 'orelha', () => mem.med.f2, 'Vença a Dona Cida'], ['pirata', 'cabeca', () => mem.med.f3, 'Vença o carteiro'], ['mascara', 'rosto', () => mem.med.f4, 'Vença o Rodrigo'],
  ['capacete', 'cabeca', () => mem.maior >= 41, 'Chegue à Lua'], ['cartola', 'cabeca', () => mem.med.dia, 'Resolva um desafio do dia'], ['capa', 'costas', () => mem.med.dez, 'Acerte 10 seguidas'],
  ['coroa', 'cabeca', () => mem.med.tranquilo || mem.med.classico, 'Zere o jogo'], ['asas', 'costas', () => mem.med.classico || mem.med.pesadelo, 'Zere no Clássico']];
const NOMEPECA = { gravata: 'Gravata', bone: 'Boné', laco: 'Laço', cachecol: 'Cachecol', oculos: 'Óculos', fone: 'Fone', pirata: 'Chapéu de pirata', mascara: 'Máscara', capacete: 'Capacete espacial', cartola: 'Cartola', capa: 'Capa', coroa: 'Coroa', asas: 'Asas' };
const JOGOS_SERIE = [['Caramelo Quiz 1', 'genio-quiz-caramelo-1', '1'], ['Caramelo Quiz 2', 'genio-quiz-caramelo-2', '2'], ['Caramelo Quiz 3', 'caramelo-quiz-3', '3'], ['Caramelo Quiz da Copa', 'caramelo-quiz-copa-com-rodrigo', 'copa'], ['Caramelo Quiz 4', 'caramelo-quiz-4', '4'], ['Caramelo Quiz 5', 'caramelo-quiz-5', '5']];
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const ABRE = {
  roupas() {
    $('espelho').innerHTML = caramelo(mem.roupa);
    $('pecas').replaceChildren(...PECAS.map(([n, lugar, ok, como]) => { const b = document.createElement('button'), livre = ok(), on = mem.roupa.includes(n); b.className = 'cartao' + (on ? ' on' : '') + (livre ? '' : ' fechado'); b.innerHTML = `${desenho(livre ? 'a_' + n : 'cadeado')}<span>${livre ? TX(NOMEPECA[n]) : TX(como)}</span>`; b.setAttribute('aria-pressed', on);
      b.onclick = () => { if (!livre) return somErro(); mem.roupa = on ? mem.roupa.filter(x => x !== n) : [...mem.roupa.filter(x => PECAS.find(q => q[0] === x)[1] !== lugar), n]; salva(); toca([[420, 620, .08]]); ABRE.roupas(); }; return b; }));
  },
  medalhas() {
    $('nmed').textContent = T`${Object.keys(mem.med).length} de ${MEDALHAS.length} medalhas`;
    $('lmed').innerHTML = MEDALHAS.map(([id, n, d]) => `<div class="cartao ${mem.med[id] ? 'on' : 'fechado'}">${desenho(mem.med[id] ? 'medalha' : 'oculto')}<span><b>${TX(n)}</b>${id === 'lua' || id === 'numero' ? mem.med[id] ? TX(d) : '???' : TX(d)}</span></div>`).join('');
  },
  treino() {
    const l = PERGUNTAS.map((p, i) => [p, i]).filter(([p, i]) => p.tipo && i < TOTAL), v = l.filter(([, i]) => mem.vistos[i]);
    $('ntre').textContent = v.length ? T`Repita sem perder nada. Liberadas: ${v.length} de ${l.length}.` : T`Vença brincadeiras na aventura para liberar aqui.`;
    $('ltre').replaceChildren(...v.map(([p, i]) => { const b = document.createElement('button'); b.className = 'cartao'; b.innerHTML = `<b class="n">${i}</b><span></span>`; b.lastChild.textContent = p.q.replace(/^[^.!?]*[:] /, '').slice(0, 58) + '…'; b.onclick = () => treina(i); return b; }));
  },
  dupla() {},
  criar() { $('cq').focus({ preventScroll: true }); $('clink').hidden = true; },
  jogos() { $('serie').innerHTML = JOGOS_SERIE.map(([n, r, i]) => `<a class="cartao" href="https://luciaocchialini-cmyk.github.io/${r}/" target="_blank" rel="noopener"><img src="icons/serie/${i}.png" alt="" width="90" height="90"><span>${TX(n)}</span></a>`).join('') + `<div class="cartao on"><img src="icons/caramelo-quiz-6-180.png" alt="" width="90" height="90"><span>Caramelo Quiz 6<br>${T`Você está aqui!`}</span></div>`; },
  extras() { const d = mem.dias[hoje()]; $('ediat').textContent = d ? T`Feito hoje!` : T`Um novo por dia`; },
  diploma() { $('apelido').value = mem.apelido; const tem = ['pesadelo', 'classico', 'tranquilo'].filter(m => mem.venceu[m]); $('dipno').hidden = !!tem.length; $('dipsim').hidden = !tem.length; if (tem.length) fazDiploma(tem[0]); },
};
const treina = i => mostra({ p: PERGUNTAS[i], i, rotulo: T`Treino`, nome: T`Pergunta ${i}`, fim: ok => ok ? tela('treino') : treina(i) });
function dia() {
  const d = hoje(), p = desafioDoDia(d);
  mostra({ p, i: -1, semdica: 1, rotulo: T`Dia`, nome: d.split('-').reverse().join('/'), fim: ok => { if (!ok) return dia(); if (!mem.dias[d]) { mem.dias[d] = 1; mem.ossos += 5; } ganha('dia'); if (Object.keys(mem.dias).length >= 7) ganha('semana'); salva(); tela('extras'); } });
}
const DUPLAS = {
  montes: () => ({ tipo: 'montes', dupla: 1, coisa: 'osso', montes: [3, 5, 7], q: T`Duelo dos ossos! Peguem quantos quiserem de UM monte. Quem pegar o último osso ganha.` }),
  mordida: () => ({ tipo: 'mordida', dupla: 1, n: 5, q: T`Mordidas! Cada mordida leva tudo à direita e para baixo. Quem comer o pão queimado perde.` }),
  gols: () => ({ tipo: 'gols', dupla: 1, gols: 5, q: T`Futebol! O gato joga em cima e o caramelo, embaixo. Vence quem fizer 5 gols.` }),
};
document.querySelectorAll('[data-dupla]').forEach(b => b.onclick = () => mostra({ p: { a: [], ...DUPLAS[b.dataset.dupla]() }, i: -1, rotulo: T`A dois`, volta: 'dupla', fim() {} }));

/* ---------- Diploma ---------- */
async function fazDiploma(modo) {
  const c = $('dipc'), x = c.getContext('2d'), W = c.width = 1000, H = c.height = 1300; await document.fonts.load('60px Paint');
  const img = s => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" ')); });
  const [cao, med, gato] = await Promise.all([caramelo(['capa', 'coroa', 'gravata']), desenho('medalha'), desenho(modo === 'tranquilo' ? 'gato' : 'gatotriste')].map(img));
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.lineWidth = 34; x.strokeStyle = '#7c3a10'; x.strokeRect(17, 17, W - 34, H - 34); x.lineWidth = 12; x.strokeStyle = '#d98c3b'; x.strokeRect(50, 50, W - 100, H - 100);
  x.fillStyle = '#000'; x.textAlign = 'center';
  const t = (s, y, z, cor = '#000') => { x.fillStyle = cor; do { x.font = `${z}px Paint, Patrick, cursive`; z -= 2; } while (x.measureText(s).width > W - 170); x.fillText(s, W / 2, y); };
  t(T`DIPLOMA`, 190, 130); t('Caramelo Quiz 6: ' + T`A Coroa Roubada`, 260, 48, '#7c3a10');
  if (cao) x.drawImage(cao, 250, 290, 500, 500); if (med) x.drawImage(med, 90, 480, 170, 170); if (gato) x.drawImage(gato, 740, 560, 180, 180);
  t(mem.apelido || T`Lenda da Coroa`, 900, 100, '#a14d12'); t(T`zerou os 5 mundos no modo ${NOMES[modo]}`, 975, 50);
  t(T`Tempo: ${relogio(mem.tempo[modo])}   Tentativas: ${mem.tent[modo]}`, 1050, 50); t(T`Medalhas: ${Object.keys(mem.med).length} de ${MEDALHAS.length}`, 1125, 50); t(T`Assinado: Dom Bigode (de má vontade)`, 1210, 38, '#7c3a10');
  $('dipi').src = c.toDataURL('image/png');
}
let espDip; $('apelido').oninput = () => { mem.apelido = $('apelido').value.trim(); salva(); clearTimeout(espDip); espDip = setTimeout(ABRE.diploma, 500); };
$('dipsalva').onclick = () => $('dipc').toBlob(async b => {
  const f = new File([b], 'diploma-caramelo-quiz-6.png', { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click();
});

/* ---------- Pergunta de um amigo ---------- vai inteira dentro do link, sem passar por nenhum servidor */
$('cfaz').onclick = () => {
  const v = ['cq', 'c0', 'c1', 'c2', 'c3'].map(i => $(i).value.trim()); if (v.some(x => !x)) return $('cmsg').textContent = T`Preencha a pergunta e as 4 respostas.`;
  const dados = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([...v, +$('ccerta').value])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  $('clink').hidden = false; $('curl').value = SITE + '#amigo=' + dados; $('cmsg').textContent = T`Pronto! Mande este link para um amigo.`; ganha('autor');
};
$('ccopia').onclick = async () => { const u = $('curl').value; try { if (navigator.share) return await navigator.share({ text: T`Quero ver você acertar a minha pergunta no Caramelo Quiz 6!`, url: u }); await navigator.clipboard.writeText(u); $('cmsg').textContent = T`Link copiado!`; } catch (e) { if (e.name !== 'AbortError') { $('curl').select(); $('cmsg').textContent = T`Segure o link para copiar.`; } } };
$('ctesta').onclick = () => amigo($('curl').value.split('#amigo=')[1]);
function amigo(d) {
  try {
    const l = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(d.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))), t = l.slice(0, 5).map((x, i) => String(x).slice(0, i ? 40 : 140)); if (t.length < 5) return;
    const joga = () => mostra({ p: { q: t[0], a: t.slice(1), c: l[5] & 3, z: Array(4).fill(T`Essa não! Tente outra.`) }, i: -1, rotulo: T`Amigo`, nome: T`Pergunta de um amigo`, fim: ok => { if (!ok) return joga(); history.replaceState(null, '', location.pathname); tela('menu'); } }); joga();
  } catch {}
}

/* ---------- Troca de idioma ---------- */
const PT = { perguntas: [...PERGUNTAS], titulos: TITULOS.map(t => [...t]), elogios: [...ELOGIOS], provoca: [...PROVOCA] };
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
  PROVOCA.splice(0, PROVOCA.length, ...PT.provoca.map(TX));
  fixos.forEach(([s, poe]) => poe(TX(s)));
  document.documentElement.lang = en ? 'en' : 'pt-BR';
  $('idioma').textContent = en ? 'Português' : 'English';
  $('idioma').lang = en ? 'pt-BR' : 'en';
}

/* ---------- Botões fixos ---------- */
/* O caramelo da esquerda usa a sua roupa; o da direita troca quando a gente toca */
const ROUPAS = [['capa', 'mascara'], ['pirata', 'gravata'], ['capacete'], ['asas', 'laco'], ['fone', 'cachecol'], ['oculos', 'bone', 'gravata'], ['cartola', 'gravata']]; let kr = 0;
const vesteMenu = () => { $('cao1').innerHTML = caramelo(mem.roupa); $('cao2').innerHTML = caramelo(ROUPAS[kr]); };
$('cao1').onclick = () => tela('roupas');
$('cao2').onclick = () => { kr = (kr + 1) % ROUPAS.length; vesteMenu(); toca([[420, 620, .08]]); $('cao2').firstChild.animate([{ transform: 'none' }, { transform: 'translateY(-7%)' }, { transform: 'none' }], 220); };
document.querySelectorAll('[data-des]').forEach(e => e.insertAdjacentHTML('afterbegin', desenho(e.dataset.des)));
document.querySelectorAll('[data-vai]').forEach(b => b.onclick = () => tela(b.dataset.vai));
/* Segredos: 10 toques na lua do menu ou no número da pergunta */
const segredo = (id, med, f) => { let n = 0, t = 0; $(id).addEventListener('click', () => { const a = Date.now(); n = a - t < 1500 ? n + 1 : 1; t = a; if (n === 10) { n = 0; if (!mem.med[med]) mem.ossos += 10; f(); ganha(med); salva(); } }); };
const chuva = d => { const e = document.createElement('div'); e.className = 'chuva'; e.innerHTML = [...Array(26)].map((_, i) => `<i style="left:${i * 37 % 100}%;animation-delay:${i * 7 % 20 / 10}s">${desenho(d)}</i>`).join(''); document.body.append(e); setTimeout(() => e.remove(), 5500); toca([[500, 900, .2], [900, 1300, .2]]); };
segredo('luinha', 'lua', () => { chuva('coroa'); $('luinha').animate([{ transform: 'none' }, { transform: 'rotate(360deg) scale(1.6)' }, { transform: 'none' }], 900); });
segredo('num', 'numero', () => { chuva('osso'); if (atual && !$('jogo').hidden) pintaDica(); });
let trollou = false; // a primeira trollagem é no próprio menu
$('jogar').onclick = () => { if (trollou) { $('jogar').textContent = T`Começar`; return tela('modos'); } trollou = true; $('jogar').textContent = T`Peguei! De novo`; $('jogar').animate([{ transform: 'none' }, { transform: 'translate(12px,-10px) rotate(4deg)' }, { transform: 'none' }], 300); somTec(); };
for (const m of ['classico', 'tranquilo', 'pesadelo']) $(m).onclick = () => comeca(m);
$('continuar').onclick = segue;
$('edia').onclick = dia;
$('sair').onclick = () => tela(!atual || atual.run ? 'menu' : atual.volta || (atual.rotulo === T`Treino` ? 'treino' : 'extras'));
const mostraSom = () => { $('som').textContent = mem.som ? T`Som: sim` : T`Som: não`; $('mus').classList.toggle('off', !mem.musica || !mem.som); $('mus').setAttribute('aria-pressed', mem.musica); if (!$('jogo').hidden && atual) { const k = atual.run ? mundo(atual.run.i) : 0; musica(-1); musica(k); } };
$('som').onclick = () => { mem.som = !mem.som; salva(); mostraSom(); };
$('mus').onclick = () => { mem.musica = !mem.musica; if (mem.musica) mem.som = true; salva(); toca([[600, 700, .05]]); mostraSom(); };
$('idioma').onclick = () => { mem.idioma = ingles() ? 'pt' : 'en'; salva(); traduz(); mostraSom(); tela('menu'); };
traduz(); mostraSom(); tela('menu');

/* Endereços especiais: #festa (só a animação), #jogos (a série toda), #amigo=... (pergunta de um amigo) */
const h = location.hash;
if (/^#festa/.test(h)) festa(() => {}, h === '#festa-tranquilo' ? 'tranquilo' : 'classico');
if (h === '#jogos') tela('jogos');
if (h.startsWith('#amigo=')) amigo(h.slice(7));
addEventListener('hashchange', () => { if (location.hash.startsWith('#amigo=')) amigo(location.hash.slice(7)); });

/* Funciona sem internet quando instalado pelo GitHub Pages */
if (location.hostname.endsWith('github.io') && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
