/* As brincadeiras do Caramelo Quiz 6. Cada uma recebe a pergunta (p) e as ferramentas do motor (m):
   m.palco(html), m.botao(html, ação, classe), m.diz(texto), m.certo(), m.errado(botão, texto), m.depois, m.cada, m.toca, m.T, m.preso()
   Com p.dupla, as de chefão viram jogo para duas pessoas e terminam em m.vence(texto). */
const CORES6 = ['#e3342f', '#2563c9', '#ffd21f', '#58b947', '#8d2bd1', '#f39a2e', '#ff9ec4', '#5bd0d0'];
const SINAIS = ['', '★', '●', '▲', '■', '♥', '✚', '◆']; // para não depender só da cor
const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
const MORADORES = ['vovo', 'padeiro', 'carteiro', 'rodrigofeliz', 'gato', 'peixe', 'galinha', 'caracol', 'pizza', 'queijo', 'pao', 'ovo'];

const JOGOS = {
  /* Descobrir a palavra */
  termo(p, m) {
    const alvo = p.palavras[Math.floor(Math.random() * p.palavras.length)], c = m.palco(`<div class="termo"><div class="linhas">${'<div>' + '<b></b>'.repeat(5) + '</div>'}</div><div class="teclas"></div></div>`).firstChild;
    c.firstChild.innerHTML = ('<div>' + '<b></b>'.repeat(5) + '</div>').repeat(p.max); c.dataset.alvo = alvo;
    let n = 0, at = ''; const teclas = {};
    const pinta = () => [...c.firstChild.children[n].children].forEach((b, k) => b.textContent = at[k] || '');
    const tecla = t => {
      if (t === '<') at = at.slice(0, -1);
      else if (t !== 'OK') { if (at.length < 5) at += t; }
      else {
        if (at.length < 5) return m.diz(m.T`Faltam letras!`);
        const cor = Array(5).fill('nao'), sobra = [];
        [...alvo].forEach((l, k) => at[k] === l ? cor[k] = 'sim' : sobra.push(l));
        [...at].forEach((l, k) => { const i = sobra.indexOf(l); if (cor[k] === 'nao' && i >= 0) { cor[k] = 'quase'; sobra.splice(i, 1); } });
        [...c.firstChild.children[n].children].forEach((b, k) => { b.className = cor[k]; const q = teclas[at[k]]; if (cor[k] === 'sim' || !q.classList.contains('sim') && !(cor[k] === 'nao' && q.classList.contains('quase'))) q.className = cor[k]; });
        m.toca([[300, 500, .1]]);
        if (at === alvo) return m.certo();
        at = ''; if (++n === p.max) return m.errado(null, p.z[0] + ' ' + alvo);
        return m.diz(m.T`Tentativa ${n + 1} de ${p.max}`);
      }
      pinta();
    };
    for (const l of ['QWERTYUIOP', 'ASDFGHJKL', '<ZXCVBNM+']) { const d = document.createElement('div'); for (const t of l) { const k = t === '+' ? 'OK' : t, b = m.botao(t === '<' ? '←' : k, () => tecla(k)); if (t === '<') b.setAttribute('aria-label', m.T`Apagar`); teclas[k] = b; d.append(b); } c.lastChild.append(d); }
    m.diz(m.T`Tentativa ${1} de ${p.max}`);
  },

  /* Potes de tinta */
  tubos(p, m) {
    let g = p.potes.map(x => [...x]), sel = -1; const c = m.palco('<div class="potes"></div>').firstChild;
    c.style.setProperty('--n', Math.ceil(g.length / (g.length > 7 ? 2 : 1)));
    const pinta = () => { [...c.children].forEach((b, k) => { b.classList.toggle('pega', sel === k); b.innerHTML = g[k].map(x => `<i style="background:${CORES6[x]}">${SINAIS[x]}</i>`).join(''); }); };
    g.forEach((_, k) => { const b = m.botao('', () => {
      if (sel < 0) { if (g[k].length) sel = k; return pinta(); }
      if (sel === k) { sel = -1; return pinta(); }
      const a = g[sel], d = g[k], cor = a.at(-1);
      if (d.length === 4 || d.length && d.at(-1) !== cor) { sel = g[k].length ? k : -1; return pinta(); }
      while (a.at(-1) === cor && d.length < 4) d.push(a.pop());
      sel = -1; m.toca([[300, 600, .12]]); pinta();
      if (g.every(x => !x.length || x.length === 4 && x.every(y => y === x[0]))) m.certo();
    }); b.setAttribute('aria-label', m.T`Pote ${k + 1}`); c.append(b); });
    pinta(); m.recomeca(() => { g = p.potes.map(x => [...x]); sel = -1; pinta(); });
  },

  /* Desenho secreto: vale qualquer pintura que respeite os números */
  nono(p, m) {
    const n = p.grade.length, conta = l => l.join('').split('0').filter(Boolean).map(x => x.length), R = p.grade.map(l => conta([...l].map(x => x === '#' ? 1 : 0))), C = R.map((_, x) => conta(p.grade.map(l => l[x] === '#' ? 1 : 0)));
    let e = Array(n * n).fill(0), modo = 1, pondo = null;
    const c = m.palco(`<div class="nono" style="--n:${n}"><i></i>${C.map(x => `<i class="co">${(x.length ? x : [0]).join('<br>')}</i>`).join('')}${R.map((r, y) => `<i class="li">${(r.length ? r : [0]).join(' ')}</i>` + '<button></button>'.repeat(n)).join('')}</div><div class="ops"></div>`).firstChild;
    const cel = [...c.querySelectorAll('button')], co = [...c.querySelectorAll('.co')], li = [...c.querySelectorAll('.li')];
    const pinta = () => {
      cel.forEach((b, k) => { b.className = ['', 'cheia', 'xis'][e[k]]; b.textContent = e[k] === 2 ? '×' : ''; });
      const f = k => e[k] === 1 ? 1 : 0; let ok = 0;
      R.forEach((r, y) => { const v = conta([...Array(n)].map((_, x) => f(y * n + x))) + '' === r + ''; li[y].classList.toggle('ok', v); ok += v; });
      C.forEach((r, x) => { const v = conta([...Array(n)].map((_, y) => f(y * n + x))) + '' === r + ''; co[x].classList.toggle('ok', v); ok += v; });
      if (ok === 2 * n) { pondo = null; m.certo(); }
    };
    const acha = ev => cel.indexOf(document.elementFromPoint(ev.clientX, ev.clientY));
    c.onpointerdown = ev => { if (m.preso()) return; const k = acha(ev); if (k < 0) return; ev.preventDefault(); pondo = e[k] === modo ? 0 : modo; e[k] = pondo; m.toca([[400, 450, .03]]); pinta(); };
    c.onpointermove = ev => { if (pondo === null || !ev.buttons || m.preso()) return; const k = acha(ev); if (k >= 0 && e[k] !== pondo) { e[k] = pondo; pinta(); } };
    c.onpointerup = c.onpointercancel = () => pondo = null;
    cel.forEach((b, k) => { b.setAttribute('aria-label', m.T`Linha ${Math.floor(k / n) + 1}, coluna ${k % n + 1}`); b.onclick = ev => { if (ev.detail === 0 && !m.preso()) { e[k] = e[k] === modo ? 0 : modo; pinta(); } }; });
    const ops = c.nextSibling, tr = m.botao(m.T`Pintar`, b => { modo = 3 - modo; b.textContent = modo === 1 ? m.T`Pintar` : m.T`Marcar X`; }, 'placa'); ops.append(tr);
    m.recomeca(() => { e = Array(n * n).fill(0); pinta(); }, ops); pinta();
  },

  /* Engarrafamento */
  vagas(p, m) {
    let pos = p.carros.map(q => q[3] ? q[0] : q[1]); const c = m.palco('<div class="vagas"><u></u></div>').firstChild;
    const g = i => { const s = new Set(); p.carros.forEach((q, k) => { if (k !== i) for (let j = 0; j < q[2]; j++) s.add(q[3] ? q[1] * 6 + pos[k] + j : (pos[k] + j) * 6 + q[0]); }); return s; };
    const els = p.carros.map((q, i) => {
      const [x, y, l, h] = q, b = document.createElement('button'); b.type = 'button';
      b.className = h ? 'deitado' : 'empe'; b.style.background = i ? ['#5bb8f0', '#ffd21f', '#58b947', '#c79bf0', '#f39a2e', '#aab2bb', '#ff9ec4'][(i - 1) % 7] : '#e3342f';
      b.style.width = `calc(100%/6*${h ? l : 1} - 6px)`; b.style.height = `calc(100%/6*${h ? 1 : l} - 6px)`; b.dataset.i = i; b.setAttribute('aria-label', i ? m.T`Carro ${i}` : m.T`Carro vermelho`);
      const poe = v => { b.style[h ? 'left' : 'top'] = `calc(100%/6*${v} + 3px)`; b.style[h ? 'top' : 'left'] = `calc(100%/6*${h ? y : x} + 3px)`; };
      const faixa = () => { const s = g(i), z = v => h ? y * 6 + v : v * 6 + x; let a = pos[i], d = pos[i]; while (a > 0 && !s.has(z(a - 1))) a--; while (d + l < 6 && !s.has(z(d + l))) d++; return [a, d]; };
      const larga = v => { pos[i] = v; poe(v); m.toca([[200, 230, .05]]); if (!i && v === 4) { b.style.left = '100%'; m.certo(); } };
      let ini = null;
      b.onpointerdown = e => { if (m.preso()) return; b.setPointerCapture(e.pointerId); ini = [h ? e.clientX : e.clientY, ...faixa()]; };
      b.onpointermove = e => { if (!ini || m.preso()) return; const v = Math.max(ini[1], Math.min(ini[2], pos[i] + ((h ? e.clientX : e.clientY) - ini[0]) / (c.clientWidth / 6))); ini[3] = v; poe(v); };
      b.onpointerup = b.onpointercancel = () => { if (!ini) return; const v = ini[3]; ini = null; if (v !== undefined && !m.preso()) larga(Math.round(v)); };
      b.onkeydown = e => { const d = { ArrowLeft: h && -1, ArrowRight: h && 1, ArrowUp: !h && -1, ArrowDown: !h && 1 }[e.key]; if (!d || m.preso()) return; e.preventDefault(); const [a, z] = faixa(), v = pos[i] + d; if (v >= a && v <= z) larga(v); };
      c.append(b); poe(pos[i]); return poe;
    });
    m.recomeca(() => { pos = p.carros.map(q => q[3] ? q[0] : q[1]); els.forEach((f, i) => f(pos[i])); });
  },

  /* Chaves com valor secreto */
  chaves(p, m) {
    let e = p.pesos.map(() => 0), k = 0, t = 0; const c = m.palco('<div class="luzes"><div class="visores"><span></span><span></span></div><div class="chs"></div></div>').firstChild, [a, b] = c.querySelectorAll('span');
    const pinta = () => { a.innerHTML = `<small>${m.T`Alvo ${k + 1} de ${p.alvos.length}`}</small>${p.alvos[k]}`; b.innerHTML = `<small>${m.T`Agora`}</small>${e.reduce((s, x, i) => s + x * p.pesos[i], 0)}`; m.diz(m.T`Toques: ${t} de ${p.max}`); };
    p.pesos.forEach((_, i) => c.lastChild.append(m.botao(`<i></i>${'ABCDEF'[i]}`, x => {
      e[i] ^= 1; t++; x.classList.toggle('on', !!e[i]); m.toca([[e[i] ? 500 : 300, 400, .06]]);
      if (e.reduce((s, y, j) => s + y * p.pesos[j], 0) === p.alvos[k]) { if (++k === p.alvos.length) { k--; pinta(); return m.certo(); } m.toca([[700, 900, .15]]); }
      pinta(); if (t >= p.max) m.errado(null, p.z[0]);
    })));
    pinta();
  },

  /* Resta um em triângulo */
  resta(p, m) {
    const L = [], id = (r, c) => r * (r + 1) / 2 + c;
    for (let r = 0; r < 5; r++) for (let c = 0; c <= r; c++) for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1]]) { const r2 = r + 2 * a, c2 = c + 2 * b; if (r2 >= 0 && r2 < 5 && c2 >= 0 && c2 <= r2) L.push([id(r, c), id(r + a, c + b), id(r2, c2)]); }
    let g, sel; const c = m.palco('<div class="resta"></div>').firstChild; let n = 0;
    const pinta = () => { [...c.querySelectorAll('button')].forEach((b, k) => { b.classList.toggle('bola', !!g[k]); b.classList.toggle('pega', sel === k); }); const s = g.filter(Boolean).length; m.diz(m.T`Bolas: ${s}. Meta: ${p.sobra}.`); return s; };
    for (let r = 0; r < 5; r++) { const d = document.createElement('div'); for (let q = 0; q <= r; q++) { const k = n++; const b = m.botao('', () => {
      if (g[k]) { sel = sel === k ? -1 : k; return pinta(); }
      const j = L.find(x => x[0] === sel && x[2] === k && g[x[1]]); if (!j) return;
      g[sel] = 0; g[j[1]] = 0; g[k] = 1; sel = -1; m.toca([[350, 700, .1]]);
      if (pinta() <= p.sobra) return m.certo();
      if (!L.some(x => g[x[0]] && g[x[1]] && !g[x[2]])) m.diz(m.T`Travou! Toque em Recomeçar.`);
    }); b.setAttribute('aria-label', m.T`Casa ${k + 1}`); d.append(b); } c.append(d); }
    const zera = () => { g = Array(15).fill(1); g[p.vazio] = 0; sel = -1; pinta(); }; zera(); m.recomeca(zera);
  },

  /* Chefão Seu Zé: mordidas na bandeja */
  mordida(p, m) {
    const n = p.n; let l = Array(n).fill(n), vez = 0; const c = m.palco(`<div class="bandeja" style="--n:${n}"></div>`).firstChild;
    const memo = {}, morde = (l, x, y) => l.map((v, i) => i >= y ? Math.min(v, x) : v), jogadas = l => l.flatMap((v, y) => [...Array(v)].map((_, x) => [x, y])).filter(([x, y]) => x || y);
    const ganha = l => memo[l] ??= jogadas(l).some(([x, y]) => !ganha(morde(l, x, y)));
    const pinta = () => { [...c.children].forEach((b, k) => { const some = k % n >= l[Math.floor(k / n)]; b.disabled = some; b.innerHTML = some ? '' : desenho('pao'); }); c.dataset.vez = vez; };
    const joga = (x, y) => {
      const quem = vez; l = morde(l, x, y); vez = 1 - vez; pinta(); m.toca([[200, 90, .12]]);
      if (!x && !y) return p.dupla ? m.vence(m.T`Jogador ${2 - quem} venceu!`) : quem ? m.certo() : m.errado(null, p.z[0]);
      if (p.dupla) return m.diz(m.T`Vez do jogador ${vez + 1}`);
      if (!vez) return m.diz(m.T`Sua vez!`);
      m.diz(m.T`Seu Zé está pensando…`);
      m.depois(() => { const j = jogadas(l); if (!j.length) return joga(0, 0); const boa = j.find(([x, y]) => !ganha(morde(l, x, y))) || j.sort((a, b) => b[0] + b[1] - a[0] - a[1])[0]; joga(...boa); }, 900);
    };
    for (let k = 0; k < n * n; k++) { const b = m.botao('', () => { if (p.dupla || !vez) joga(k % n, Math.floor(k / n)); }, k ? '' : 'queimado'); b.setAttribute('aria-label', m.T`Pão, linha ${Math.floor(k / n) + 1}, coluna ${k % n + 1}`); c.append(b); }
    pinta(); m.diz(p.dupla ? m.T`Vez do jogador ${1}` : m.T`Sua vez!`);
  },

  /* Maior e menor */
  futo(p, m) {
    const n = p.n; let g = [...p.dados].map(Number); const w = 2 * n - 1;
    const c = m.palco(`<div class="futo" style="grid-template-columns:repeat(${n - 1},1fr .38fr) 1fr"></div>`).firstChild, casas = [];
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      if (y % 2 || x % 2) { const a = y % 2 ? [(y - 1) / 2 * n + x / 2, (y + 1) / 2 * n + x / 2] : [y / 2 * n + (x - 1) / 2, y / 2 * n + (x + 1) / 2], s = x % 2 && y % 2 ? null : p.sinais.find(q => a.includes(q[0]) && a.includes(q[1])), i = document.createElement('i'); if (s) i.textContent = y % 2 ? (s[0] === a[0] ? '∧' : '∨') : (s[0] === a[0] ? '<' : '>'); c.append(i); continue; }
      const k = y / 2 * n + x / 2, b = m.botao(g[k] || '', () => { if (+p.dados[k]) return; g[k] = (g[k] + 1) % (n + 1); m.toca([[400, 440, .04]]); b.textContent = g[k] || ''; confere(); }, +p.dados[k] ? 'fixo' : ''); casas[k] = b; b.setAttribute('aria-label', m.T`Linha ${Math.floor(k / n) + 1}, coluna ${k % n + 1}`); c.append(b);
    }
    const confere = () => {
      const erro = new Set(); g.forEach((v, k) => g.forEach((u, j) => { if (v && j !== k && u === v && (j % n === k % n || Math.floor(j / n) === Math.floor(k / n))) erro.add(k); }));
      p.sinais.forEach(([a, b]) => { if (g[a] && g[b] && g[a] >= g[b]) { erro.add(a); erro.add(b); } });
      casas.forEach((b, k) => b.classList.toggle('ruim', erro.has(k)));
      if (!erro.size && g.every(Boolean)) m.certo();
    };
    m.recomeca(() => { g = [...p.dados].map(Number); casas.forEach((b, k) => b.textContent = g[k] || ''); confere(); });
  },

  /* Mancha de tinta */
  tinta(p, m) {
    const n = p.n; let g = [...p.grade].map(Number), t = 0; const c = m.palco(`<div class="mancha" style="--n:${n}">${'<i></i>'.repeat(n * n)}</div><div class="tintas"></div>`).firstChild;
    const pinta = () => { [...c.children].forEach((e, k) => e.style.background = CORES6[g[k]]); m.diz(m.T`Pinturas: ${t} de ${p.max}`); };
    for (let k = 0; k < p.cores; k++) { const b = m.botao('', () => {
      const o = g[0]; if (o === k) return; const f = [0]; g[0] = k;
      while (f.length) { const u = f.pop(); for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const x = u % n + a, y = Math.floor(u / n) + b, z = y * n + x; if (x >= 0 && y >= 0 && x < n && y < n && g[z] === o) { g[z] = k; f.push(z); } } }
      t++; m.toca([[300 + k * 60, 340 + k * 60, .08]]); pinta();
      if (g.every(x => x === g[0])) return m.certo(); if (t >= p.max) m.errado(null, p.z[0]);
    }); b.style.background = CORES6[k]; b.setAttribute('aria-label', m.T`Cor ${k + 1}`); c.nextSibling.append(b); }
    pinta();
  },

  /* Lâmpada em código */
  morse(p, m) {
    const c = m.palco(`<div class="morse"><b></b><div class="tab">${Object.entries(MORSE).map(([l, s]) => `<span>${l} <i>${s.replace(/\./g, '•').replace(/-/g, '–')}</i></span>`).join('')}</div></div>`).firstChild, luz = c.firstChild; let vezes = p.vezes || 99, ativo = false;
    const pisca = () => { if (ativo || !vezes) return; vezes--; ativo = true; let t = 500;
      for (const l of p.palavra) { for (const s of MORSE[l]) { const d = p.ms * (s === '.' ? 1 : 3); m.depois(() => { luz.classList.add('on'); m.toca([[600, 600, d / 1000]]); }, t); m.depois(() => luz.classList.remove('on'), t + d); t += d + p.ms; } t += p.ms * 4; }
      m.depois(() => { ativo = false; bt.disabled = !vezes; if (p.vezes) m.diz(m.T`Repetições: ${vezes}`); }, t); };
    const bt = m.botao(m.T`Repetir`, pisca, 'placa'); luz.after(bt); if (p.vezes) vezes++; pisca();
  },

  /* Ligar os pares */
  fluxo(p, m) {
    const n = p.n; let cam = p.pares.map(() => []), at = -1; const dono = {}; p.pares.forEach((q, i) => q.forEach(k => dono[k] = i));
    const c = m.palco(`<div class="fluxo" style="--n:${n}">${[...Array(n * n)].map((_, k) => `<i>${k in dono ? `<b style="background:${CORES6[dono[k]]}">${dono[k] + 1}</b>` : ''}</i>`).join('')}<svg viewBox="0 0 ${n} ${n}"></svg></div>`).firstChild, svg = c.lastChild;
    const pinta = () => { svg.innerHTML = cam.map((l, i) => l.length > 1 ? `<polyline points="${l.map(k => (k % n + .5) + ',' + (Math.floor(k / n) + .5)).join(' ')}" stroke="#000" stroke-width=".42"/><polyline points="${l.map(k => (k % n + .5) + ',' + (Math.floor(k / n) + .5)).join(' ')}" stroke="${CORES6[i]}" stroke-width=".3"/>` : '').join(''); const s = new Set(cam.flat()); m.diz(m.T`Quadrados: ${s.size} de ${n * n}`); return s.size; };
    const feito = i => cam[i].length > 1 && p.pares[i].every(k => cam[i].includes(k));
    const qual = e => { const r = c.getBoundingClientRect(), b = c.clientLeft, x = Math.floor((e.clientX - r.left - b) / (r.width - 2 * b) * n), y = Math.floor((e.clientY - r.top - b) / (r.height - 2 * b) * n); return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x; };
    const entra = k => { const l = cam[at], u = l.at(-1); if (k === u) return; const i = l.indexOf(k); if (i >= 0) { cam[at] = l.slice(0, i + 1); return pinta(); }
      if (Math.abs(k % n - u % n) + Math.abs(Math.floor(k / n) - Math.floor(u / n)) !== 1 || feito(at) || k in dono && dono[k] !== at) return;
      cam = cam.map((q, j) => j !== at && q.includes(k) ? q.slice(0, q.indexOf(k)) : q); cam[at].push(k); m.toca([[300 + at * 50, 330 + at * 50, .04]]);
      if (pinta() === n * n && p.pares.every((_, i) => feito(i))) { at = -1; m.certo(); } };
    const passaPor = k => { if (at < 0 || k < 0) return; for (let s = 0; s < 2 * n && at >= 0; s++) { const u = cam[at].at(-1); if (u === k) return; const dx = k % n - u % n, dy = Math.floor(k / n) - Math.floor(u / n), z = Math.abs(dx) >= Math.abs(dy) ? u + Math.sign(dx) : u + n * Math.sign(dy); entra(z); if (at < 0 || cam[at].at(-1) !== z) return; } };
    c.onpointerdown = e => { if (m.preso()) return; const k = qual(e); if (k < 0) return; c.setPointerCapture(e.pointerId); const i = cam.findIndex(l => l.includes(k)); if (k in dono) { at = dono[k]; cam[at] = [k]; } else if (i >= 0) { at = i; cam[i] = cam[i].slice(0, cam[i].indexOf(k) + 1); } pinta(); };
    c.onpointermove = e => { if (at >= 0 && !m.preso()) passaPor(qual(e)); };
    c.onpointerup = c.onpointercancel = () => at = -1;
    pinta(); m.recomeca(() => { cam = p.pares.map(() => []); at = -1; pinta(); });
  },

  /* Espelhos */
  laser(p, m) {
    const n = p.n, V = { '/': (a, b) => [-b, -a], '\\': (a, b) => [b, a] }; let g = [...p.grade];
    const c = m.palco(`<div class="laser" style="--n:${n}"><span class="lamp" style="top:calc(100%/${n}*${p.y + .5})">${desenho('sol')}</span><svg viewBox="0 0 ${n} ${n}"></svg></div>`).firstChild, svg = c.querySelector('svg[viewBox^="0 0"]'), els = [];
    const raio = () => { let x = 0, y = p.y, a = 1, b = 0, pts = [[-.5, y + .5]], ok = false; for (let i = 0; i < 300 && x >= 0 && y >= 0 && x < n && y < n; i++) { const q = g[y * n + x]; if (y * n + x === p.fim) { ok = true; pts.push([x + .5, y + .5]); break; } if (V[q]) { pts.push([x + .5, y + .5]); [a, b] = V[q](a, b); } x += a; y += b; } if (!ok) pts.push([x + .5, y + .5]);
      const l = pts.map(q => q.join(',')).join(' '); svg.innerHTML = `<polyline points="${l}" stroke="#e3342f" stroke-width=".2"/><polyline points="${l}" stroke="#ffd21f" stroke-width=".09"/>`; return ok; };
    g.forEach((q, k) => { if (k === p.fim) { const i = document.createElement('i'); i.innerHTML = desenho('cachorro'); return svg.before(i); } if (q === '.') return svg.before(document.createElement('i'));
      const b = m.botao('<u></u>', () => { g[k] = g[k] === '/' ? '\\' : '/'; vira(); m.toca([[500, 650, .05]]); if (raio()) m.certo(); }), vira = () => b.firstChild.style.transform = `rotate(${g[k] === '/' ? -45 : 45}deg)`; els.push(vira); b.setAttribute('aria-label', m.T`Espelho ${els.length}`); b.dataset.k = k; vira(); svg.before(b); });
    raio();
  },

  /* Labirinto que some */
  invisivel(p, m) {
    const n = p.mapa.length; let x = 0, y = 0, livre = false; const c = m.palco(`<div class="chao6" style="--n:${n}">${p.mapa.join('').split('').map(q => `<i>${q === '#' ? desenho('pedra') : q === 'P' ? desenho('saida') : ''}</i>`).join('')}<b>${desenho('cachorro')}</b></div>`).firstChild, eu = c.lastChild;
    let s = p.ver; const conta = () => m.diz(m.T`Decore! ${s}`); conta();
    m.cada(() => { if (livre) return; if (--s > 0) return conta(); livre = true; c.classList.add('some'); c.dataset.pronto = 1; m.diz(m.T`Agora vá!`); }, 1000);
    return (k, b) => { if (!livre) return true; const [a, d] = [[0, -1], [0, 1], [-1, 0], [1, 0]][k], q = p.mapa[y + d]?.[x + a]; if (!q) return true;
      x += a; y += d; eu.style.transform = `translate(${x * 100}%,${y * 100}%)`; m.toca([[300, 360, .05]]);
      if (q === '#') { c.classList.remove('some'); m.errado(null, p.z[0]); } else if (q === 'P') m.certo(); return true; };
  },

  /* Chefona Dona Cida: chuva de chinelos */
  chinelos(p, m) {
    const c = m.palco(`<div class="arena"><span class="chefe6">${desenho('vovo')}</span><b>${desenho('cachorro')}</b></div>`).firstChild, eu = c.lastChild, W = c.clientWidth, H = c.clientHeight, S = Math.min(W * .15, 58), Z = S * .8;
    let x = W / 2, prox = 900, ant = performance.now(), t = 0; const ch = [];
    const vai = e => { if (m.preso()) return; x = Math.max(S / 2, Math.min(W - S / 2, e.clientX - c.getBoundingClientRect().left)); };
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); vai(e); }; c.onpointermove = vai;
    c.jogo = { ch, get x() { return x; }, W, H, S };
    m.tecla(e => { if (e.key === 'ArrowLeft') x = Math.max(S / 2, x - 26); if (e.key === 'ArrowRight') x = Math.min(W - S / 2, x + 26); });
    c.firstChild.style.width = eu.style.width = S + 'px';
    m.cada(() => { if (m.preso()) return; const ag = performance.now(), d = Math.min(50, ag - ant); ant = ag; t += d; prox -= d;
      const vovo = W / 2 + Math.sin(t / 700) * W * .4; c.firstChild.style.left = vovo - S / 2 + 'px'; eu.style.left = x - S / 2 + 'px';
      if (prox < 0) { prox = Math.max(430, 900 - t / 50); const e = document.createElement('i'); e.innerHTML = desenho('chinelo'); e.style.width = Z + 'px'; c.append(e); const mira = ch.n = (ch.n || 0) + 1; ch.push({ e, x: vovo, y: S, vx: mira % 3 ? (x - vovo) / 1500 : 0, vy: H / 1500 * (1 + t / 60000) }); }
      for (const q of [...ch]) { q.x += q.vx * d; q.y += q.vy * d; q.e.style.transform = `translate(${q.x - Z / 2}px,${q.y - Z / 2}px) rotate(${q.y * 2}deg)`; if (q.y > H + Z) { q.e.remove(); ch.splice(ch.indexOf(q), 1); } else if (Math.abs(q.x - x) < S * .46 && Math.abs(q.y - (H - S / 2)) < S * .48) return m.errado(null, p.z[0]); }
      const f = Math.ceil(p.dura - t / 1000); m.diz(m.T`Faltam ${Math.max(0, f)} segundos!`); if (t >= p.dura * 1000) m.certo(); }, 16);
  },

  /* Vizinhos */
  vizinhos(p, m) {
    const d = k => desenho(MORADORES[k]), F = { m: (a, b) => m.T`${a} e ${b}: mesma casa`, e: (a, b) => m.T`${a} logo à ESQUERDA de ${b}`, l: (a, b) => m.T`${a} ao LADO de ${b}`, p: (a, b) => m.T`${a} na casa ${b + 1}`, n: (a, b) => m.T`${a} NÃO está na casa ${b + 1}` };
    let g = Array(12).fill(-1); const c = m.palco(`<ul class="pistas">${p.pistas.map(([t, a, b]) => `<li>${F[t](d(a), t === 'p' || t === 'n' ? b : d(b))}</li>`).join('')}</ul><div class="rua6">${[1, 2, 3, 4].map(x => `<b>${x}</b>`).join('')}</div>`).lastChild;
    const pos = i => { const r = i >> 2; return [0, 1, 2, 3].find(x => g[r * 4 + x] === (i & 3)); };
    const V = { m: (a, b) => pos(a) === pos(b), e: (a, b) => pos(a) + 1 === pos(b), l: (a, b) => Math.abs(pos(a) - pos(b)) === 1, p: (a, b) => pos(a) === b, n: (a, b) => pos(a) !== b };
    const lis = [...c.previousSibling.children];
    const pinta = () => { bs.forEach((b, k) => { const r = k >> 2, rep = g[k] >= 0 && [0, 1, 2, 3].some(x => r * 4 + x !== k && g[r * 4 + x] === g[k]); b.innerHTML = g[k] < 0 ? '?' : d(r * 4 + g[k]); b.classList.toggle('ruim', rep); });
      if (g.includes(-1) || bs.some(b => b.classList.contains('ruim'))) return lis.forEach(l => l.className = ''); let ok = 0; p.pistas.forEach(([t, a, b], i) => { const v = V[t](a, b); lis[i].className = v ? 'ok' : 'ruim'; ok += v; }); if (ok === lis.length) m.certo(); };
    const bs = g.map((_, k) => { const b = m.botao('?', () => { g[k] = (g[k] + 2) % 5 - 1; m.toca([[400, 450, .04]]); pinta(); }); b.setAttribute('aria-label', m.T`Casa ${k % 4 + 1}`); c.append(b); return b; });
    m.diz(m.T`Toque nos quadros para trocar.`); m.recomeca(() => { g = Array(12).fill(-1); pinta(); });
  },

  /* Chefão carteiro: montes de cartas (ou ossos, para dois) */
  montes(p, m) {
    let g = [...p.montes], sel = [0, 0], vez = 0; const c = m.palco('<div class="montes"></div>').firstChild, coisa = p.coisa || 'carta';
    const pinta = () => { c.innerHTML = ''; c.dataset.vez = vez; c.dataset.g = g; g.forEach((n, i) => { const l = document.createElement('div'); for (let k = 0; k < n; k++) { const b = m.botao(desenho(coisa), () => { if (!p.dupla && vez) return; sel = [i, sel[0] === i && sel[1] === n - k ? 0 : n - k]; pinta(); }, sel[0] === i && k >= n - sel[1] ? 'pega' : ''); b.setAttribute('aria-label', m.T`Monte ${i + 1}, pegar ${n - k}`); l.append(b); } c.append(l); }); bt.disabled = !sel[1] || !p.dupla && vez; bt.textContent = sel[1] ? m.T`Pegar ${sel[1]}` : m.T`Pegar`; };
    const joga = (i, k) => { const quem = vez; g[i] -= k; sel = [0, 0]; vez = 1 - vez; pinta(); m.toca([[500, 250, .12]]);
      if (!g.some(Boolean)) return p.dupla ? m.vence(m.T`Jogador ${quem + 1} venceu!`) : quem ? m.errado(null, p.z[0]) : m.certo();
      if (p.dupla) return m.diz(m.T`Vez do jogador ${vez + 1}`); if (!vez) return m.diz(m.T`O carteiro pegou ${k}. Sua vez!`);
      m.diz(m.T`O carteiro está pensando…`); m.depois(() => { const x = g.reduce((a, b) => a ^ b); let j = g.findIndex(v => (v ^ x) < v); x && j >= 0 ? joga(j, g[j] - (g[j] ^ x)) : joga(g.indexOf(Math.max(...g)), 1); }, 900); };
    const bt = m.botao('', () => sel[1] && joga(...sel), 'placa'); c.after(bt); pinta(); m.diz(p.dupla ? m.T`Vez do jogador ${1}` : m.T`Sua vez! Toque nas cartas de um monte.`);
  },

  /* Chefão final: cercar o gato. Ele sempre pega o caminho mais curto até a borda. */
  cerca(p, m) {
    const n = p.n, viz = k => { const x = k % n, y = Math.floor(k / n), o = y % 2; return [[1, 0], [-1, 0], [o, -1], [o - 1, -1], [o, 1], [o - 1, 1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => b * n + a); }, borda = k => k % n === 0 || k % n === n - 1 || k < n || k >= n * n - n;
    const B = new Set(p.pedras); let g = Math.floor(n * n / 2), anda = false;
    const c = m.palco(`<div class="cerca" style="--n:${n}"></div>`).firstChild, bs = [];
    for (let k = 0; k < n * n; k++) { const b = m.botao('', () => {
      if (anda || k === g || B.has(k)) return; B.add(k); pinta(); m.toca([[180, 120, .08]]);
      const v = viz(g).filter(z => !B.has(z)); if (!v.length) { bs[g].innerHTML = desenho('gatotriste'); return m.certo(); }
      const d = Array(n * n).fill(99), f = []; for (let i = 0; i < n * n; i++) if (borda(i) && !B.has(i)) { d[i] = 0; f.push(i); } for (let i = 0; i < f.length; i++) for (const z of viz(f[i])) if (!B.has(z) && d[z] === 99) { d[z] = d[f[i]] + 1; f.push(z); }
      anda = true; m.depois(() => { anda = false; g = v.sort((a, b) => d[a] - d[b] || a - b)[0]; pinta(); m.toca([[700, 500, .08]]); if (borda(g)) m.errado(null, p.z[0]); else m.diz(d[g] === 99 ? m.T`Ele não acha a saída! Feche o cerco.` : m.T`Pedras: ${B.size - p.pedras.length}`); }, 260);
    }); b.style.left = `calc(100%/${n + .5}*${k % n + (Math.floor(k / n) % 2) / 2})`; b.style.top = `calc(100%/${n}*${Math.floor(k / n)})`; b.setAttribute('aria-label', m.T`Linha ${Math.floor(k / n) + 1}, coluna ${k % n + 1}`); bs.push(b); c.append(b); }
    const pinta = () => { bs.forEach((b, k) => { b.classList.toggle('pd', B.has(k)); b.innerHTML = k === g ? desenho('gato') : ''; }); c.dataset.gato = g; }; pinta(); m.diz(m.T`Sua vez!`);
  },

  /* Chefão Rodrigo: rebater a bola */
  gols(p, m) {
    const c = m.palco(`<div class="arena campo"><b class="r">${desenho(p.dupla ? 'gato' : 'rodrigofeliz')}</b><b class="eu">${desenho('cachorro')}</b><i>${desenho('bola')}</i></div>`).firstChild, [R, E, O] = c.children, W = c.clientWidth, H = c.clientHeight, S = Math.min(W * .19, 70), Z = S * .42;
    let xs = [W / 2, W / 2], pl = [0, 0], b, ant = performance.now(), espera = 900; R.style.width = E.style.width = S + 'px'; O.style.width = Z + 'px';
    const solta = d => { b = { x: W / 2, y: H / 2, vx: (Math.random() < .5 ? -1 : 1) * W * .3, vy: d * H * .5 }; espera = 900; };
    const mov = e => { const r = c.getBoundingClientRect(), cima = p.dupla && e.clientY < r.top + r.height / 2; xs[cima ? 0 : 1] = Math.max(S / 2, Math.min(W - S / 2, e.clientX - r.left)); };
    c.onpointerdown = e => { e.preventDefault(); mov(e); }; c.onpointermove = mov; m.tecla(e => { if (e.key === 'ArrowLeft') xs[1] = Math.max(S / 2, xs[1] - 30); if (e.key === 'ArrowRight') xs[1] = Math.min(W - S / 2, xs[1] + 30); });
    const placar = () => m.diz(p.dupla ? m.T`Gato ${pl[0]} x ${pl[1]} Caramelo` : m.T`Rodrigo ${pl[0]} x ${pl[1]} Caramelo`); placar(); solta(-1);
    c.jogo = { get b() { return b; }, xs, S, W, H };
    m.cada(() => { if (m.preso()) return; const ag = performance.now(), d = Math.min(40, ag - ant) / 1000; ant = ag;
      if (espera > 0) espera -= d * 1000; else { b.x += b.vx * d; b.y += b.vy * d; }
      if (b.x < Z / 2) { b.x = Z / 2; b.vx = Math.abs(b.vx); } if (b.x > W - Z / 2) { b.x = W - Z / 2; b.vx = -Math.abs(b.vx); }
      if (!p.dupla) { const alvo = b.vy < 0 ? b.x : W / 2, v = W * .5 * d; xs[0] += Math.max(-v, Math.min(v, alvo - xs[0])); xs[0] = Math.max(S / 2, Math.min(W - S / 2, xs[0])); }
      [[1, H - S], [-1, S]].forEach(([s, y], i) => { const x = xs[1 - i]; if (Math.sign(b.vy) === s && (s > 0 ? b.y + Z / 2 >= y && b.y < H - S * .3 : b.y - Z / 2 <= y && b.y > S * .3) && Math.abs(b.x - x) < S * .62) { b.vy = -s * Math.min(H * 1.25, Math.abs(b.vy) * 1.06); b.vx = (b.x - x) / (S * .6) * W * .95; m.toca([[260, 420, .06]]); } });
      if (b.y < -Z || b.y > H + Z) { const q = b.y < 0 ? 1 : 0; pl[q]++; placar(); m.toca([[q ? 600 : 300, q ? 900 : 150, .25]]); if (pl[q] === p.gols) return p.dupla ? m.vence(q ? m.T`O caramelo venceu!` : m.T`O gato venceu!`) : q ? m.certo() : m.errado(null, p.z[0]); solta(q ? 1 : -1); }
      R.style.left = xs[0] - S / 2 + 'px'; E.style.left = xs[1] - S / 2 + 'px'; O.style.transform = `translate(${b.x - Z / 2}px,${b.y - Z / 2}px) rotate(${b.x * 2}deg)`; }, 16);
  },
};
/* Desafio do dia: a data vira a semente, então o quebra-cabeça é igual para todo mundo. Todos nascem já com solução. */
function desafioDoDia(dia) {
  let s = 7; for (const c of dia) s = (s * 31 + c.charCodeAt(0)) % 2147483647; for (let i = 0; i < 9; i++) s = s * 48271 % 2147483647;
  const R = n => (s = s * 48271 % 2147483647) % n, tipo = ['fluxo', 'laser', 'tinta', 'chaves'][Math.floor(Date.parse(dia + 'T12:00:00Z') / 864e5) % 4], base = PERGUNTAS.find(p => p.tipo === tipo), D = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  if (tipo === 'chaves') { const o = [2, 3, 5, 7, 9, 11, 13, 16, 19, 23, 27, 31], pesos = []; while (pesos.length < 6) { const v = o[R(o.length)]; if (!pesos.includes(v)) pesos.push(v); } const alvos = [21, 44, 27, 53].map(b => pesos.reduce((t, v, i) => t + ((b + R(4)) % 64 >> i & 1) * v, 0) || pesos[0]); return { ...base, pesos, alvos, max: 34, seg: 0 }; }
  if (tipo === 'tinta') { const n = 9, k = 6, g = [...Array(n * n)].map(() => R(k)); const pinta = (g, c) => { const h = [...g], o = g[0], f = [0], v = new Set(f); while (f.length) { const u = f.pop(); h[u] = c; for (const [a, b] of D) { const x = u % n + a, y = Math.floor(u / n) + b, z = y * n + x; if (x >= 0 && y >= 0 && x < n && y < n && !v.has(z) && (g[z] === o)) { v.add(z); f.push(z); } } } return h; }, tam = g => { const f = [0], v = new Set(f); while (f.length) { const u = f.pop(); for (const [a, b] of D) { const x = u % n + a, y = Math.floor(u / n) + b, z = y * n + x; if (x >= 0 && y >= 0 && x < n && y < n && !v.has(z) && g[z] === g[0]) { v.add(z); f.push(z); } } } return v.size; }; let h = g, t = 0; while (tam(h) < n * n) { h = [...Array(k).keys()].filter(c => c !== h[0]).map(c => pinta(h, c)).sort((a, b) => tam(b) - tam(a))[0]; t++; } return { ...base, n, cores: k, grade: g.join(''), max: t, seg: 0 }; }
  if (tipo === 'laser') { const n = 7; for (;;) { const g = Array(n * n).fill('.'); for (let i = 0; i < 17; i++) g[R(n * n)] = R(2) ? '/' : '\\'; const y0 = R(n); let x = 0, y = y0, a = 1, b = 0, us = new Set(), fim = -1, passou = new Set(); for (let i = 0; i < 200 && x >= 0 && y >= 0 && x < n && y < n; i++) { const k = y * n + x, q = g[k]; if (q !== '.') { us.add(k); [a, b] = q === '/' ? [-b, -a] : [b, a]; fim = -1; } else if (!passou.has(k)) fim = k; passou.add(k); x += a; y += b; } if (us.size < 8 || fim < 0) continue; const sol = g.join(''), grade = g.map(q => q === '.' ? q : R(2) ? '/' : '\\').join(''); if (grade !== sol) return { ...base, n, y: y0, fim, grade, sol, seg: 0 }; } }
  const n = 6; for (;;) { let p = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) p.push(y * n + (y % 2 ? n - 1 - x : x)); for (let i = 0; i < 700; i++) { if (R(2)) p.reverse(); const u = p.at(-1), [a, b] = D[R(4)], x = u % n + a, y = Math.floor(u / n) + b; if (x < 0 || y < 0 || x >= n || y >= n) continue; const j = p.indexOf(y * n + x); if (j !== p.length - 2) p = [...p.slice(0, j + 1), ...p.slice(j + 1).reverse()]; } const seg = []; let i = 0; while (i < n * n) { const t = 4 + R(6); seg.push(p.slice(i, i + t)); i += t; } if (seg.length < 5 || seg.length > 7 || seg.some(q => q.length < 4)) continue; return { ...base, n, pares: seg.map(q => [q[0], q.at(-1)]), sol: seg, seg: 0 }; }
}
