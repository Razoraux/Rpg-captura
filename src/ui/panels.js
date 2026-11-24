// Telas de menu em DOM sobre a área do jogo: equipe, ficha, mochila, computador, venda, menu principal.
import { SPECIES } from '../data/species.js';
import { MOVES } from '../data/moves.js';
import { TYPES } from '../data/types.js';
import { ITEMS } from '../data/items.js';
import { creatureFrame } from '../gfx/creatures.js';
import {
  calcStats, maxHp, displayName, isAble, xpFraction, xpForLevel, disobeyChance, friendshipLabel, STATS, STAT_NAMES, healFull,
} from '../rules/creature.js';
import { partyList, reserveList, addItem, itemCount, playerStats, clockText } from '../state.js';
import { sfx, setSound, soundOn } from '../core/audio.js';

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v !== null && v !== undefined) el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return el;
};

function icon(sp, size = 22, scale = 2, view = 'front') {
  const c = h('canvas', { class: 'icon', width: size * scale, height: size * scale });
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(creatureFrame(sp, view, 0.1, size), 0, 0, size * scale, size * scale);
  return c;
}

function hpBar(c, wide = false) {
  const mx = maxHp(c), f = c.alive ? c.hp / mx : 0;
  const col = f > 0.5 ? 'var(--green)' : f > 0.2 ? 'var(--yellow)' : 'var(--red)';
  return h('div', { class: `bar ${wide ? 'wide' : ''}` }, h('i', { style: `width:${Math.round(f * 100)}%;background:${col}` }));
}
function xpBar(c) { return h('div', { class: 'bar xp' }, h('i', { style: `width:${Math.round(xpFraction(c) * 100)}%` })); }

function statusTag(c) {
  if (!c.alive) return h('span', { class: 'tag dead' }, 'MORTO');
  if (c.hp <= 0) return h('span', { class: 'tag faint' }, 'DESMAIADO');
  if (c.sequela) return h('span', { class: 'tag seq' }, 'SEQUELA');
  return null;
}

export class Panels {
  constructor(game, root) {
    this.game = game;
    this.root = root;
    this.stack = [];
  }
  get open() { return this.stack.length > 0; }

  // Painel genérico com navegação por direcional
  panel({ title, cls = '', cancel = true, build, onClose }) {
    return new Promise((resolve) => {
      const wrap = h('div', { class: `panel ${cls}` });
      const head = h('div', { class: 'panel-head' }, h('span', {}, title || ''));
      const body = h('div', { class: 'panel-body' });
      let closed = false;
      const close = (val = null) => {
        if (closed) return;
        closed = true;
        this.game.input.popListener(listener);
        wrap.remove();
        this.stack.pop();
        onClose?.();
        resolve(val);
      };
      if (cancel) head.append(h('button', { class: 'btn small back', onclick: () => { sfx('cancel'); close(null); } }, 'Voltar'));
      wrap.append(head, body);
      this.root.append(wrap);
      this.stack.push(wrap);
      const refresh = () => { body.innerHTML = ''; build(body, close, refresh); focusFirst(); };
      let focusIdx = 0;
      const buttons = () => [...wrap.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
      const setFocus = (i) => {
        const bs = buttons();
        if (!bs.length) return;
        focusIdx = (i + bs.length) % bs.length;
        bs.forEach((b) => b.classList.remove('focus'));
        bs[focusIdx].classList.add('focus');
        bs[focusIdx].scrollIntoView({ block: 'nearest' });
      };
      const focusFirst = () => {
        const bs = buttons();
        const back = bs.findIndex((b) => !b.classList.contains('back'));
        setFocus(back >= 0 ? back : 0);
      };
      const listener = (k) => {
        if (wrap !== this.stack[this.stack.length - 1]) return;
        if (k === 'down' || k === 'right') { setFocus(focusIdx + 1); sfx('select'); }
        else if (k === 'up' || k === 'left') { setFocus(focusIdx - 1); sfx('select'); }
        else if (k === 'a') { const b = buttons()[focusIdx]; if (b) b.click(); }
        else if ((k === 'b' || k === 'menu') && cancel) { sfx('cancel'); close(null); }
      };
      this.game.input.pushListener(listener);
      refresh();
    });
  }

  // ---------- Equipe ----------
  party({ mode = 'view', title = 'Equipe', item = null } = {}) {
    const g = this.game;
    return this.panel({
      title, cancel: mode !== 'forced',
      build: (body, close, refresh) => {
        const list = partyList(g.state);
        const activeIdx = g.battle ? g.battle.b.p.active : -1;
        list.forEach((c, i) => {
          const mx = maxHp(c);
          const row = h('button', { class: `row creature ${!c.alive ? 'is-dead' : c.hp <= 0 ? 'is-faint' : ''}`, onclick: async () => {
            if (mode === 'view') { sfx('confirm'); await this.summary(c, { index: i }); refresh(); return; }
            if (mode === 'switch' || mode === 'forced') {
              if (!isAble(c)) { sfx('cancel'); g.ui.toast(`${displayName(c)} não pode lutar.`); return; }
              if (i === activeIdx) { sfx('cancel'); g.ui.toast(`${displayName(c)} já está em campo.`); return; }
              sfx('confirm'); close(i); return;
            }
            if (mode === 'item') {
              if (!c.alive) { sfx('cancel'); g.ui.toast('Nada mais pode ser feito.'); return; }
              if (c.hp >= mx) { sfx('cancel'); g.ui.toast('PV já está cheio.'); return; }
              if (!g.battle && c.hp <= 0) { sfx('cancel'); g.ui.toast('Desmaiado: precisa de tratamento.'); return; }
              if (g.battle && c.hp <= 0) { sfx('cancel'); g.ui.toast('Desmaiado: o curativo não basta.'); return; }
              sfx('confirm'); close(i);
            }
          } },
          icon(c.sp),
          h('div', { class: 'grow' },
            h('div', { class: 'line' }, h('b', {}, displayName(c)), h('span', { class: 'lv' }, `Nv ${c.level}`), statusTag(c), i === activeIdx ? h('span', { class: 'tag on' }, 'EM CAMPO') : null),
            hpBar(c, true),
            h('div', { class: 'line small' }, h('span', {}, `PV ${c.alive ? c.hp : 0}/${mx}`), h('span', {}, friendshipLabel(c.friendship))),
            xpBar(c)));
          body.append(row);
        });
        if (!list.length) body.append(h('p', { class: 'empty' }, 'Nenhuma criatura na equipe.'));
        if (mode === 'view') body.append(h('p', { class: 'hint' }, 'Toque numa criatura para ver a ficha.'));
      },
    });
  }

  // ---------- Ficha ----------
  summary(c, { index = null } = {}) {
    const g = this.game;
    const sp = SPECIES[c.sp];
    return this.panel({
      title: 'Ficha', cls: 'wide',
      build: (body, close) => {
        const st = calcStats(c);
        const big = h('canvas', { class: 'portrait', width: 128, height: 128 });
        const ctx = big.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        let raf = 0;
        const t0 = performance.now();
        const anim = () => {
          if (!big.isConnected) { cancelAnimationFrame(raf); return; }
          ctx.clearRect(0, 0, 128, 128);
          ctx.drawImage(creatureFrame(c.sp, 'front', ((performance.now() - t0) / 1500) % 1, 64), 0, 0, 128, 128);
          if (!c.alive) { ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 128, 128); ctx.globalCompositeOperation = 'source-over'; }
          raf = requestAnimationFrame(anim);
        };
        requestAnimationFrame(anim);
        const lo = xpForLevel(c.level), hi = xpForLevel(c.level + 1);
        const types = sp.types.map((t) => h('span', { class: 'type', style: `background:${TYPES[t].color}` }, TYPES[t].name));
        body.append(h('div', { class: 'sum-top' },
          big,
          h('div', { class: 'grow' },
            h('h3', {}, displayName(c), c.nick ? h('small', {}, ` (${sp.name})`) : null),
            h('div', { class: 'line' }, ...types, h('span', { class: 'lv' }, `Nv ${c.level}`), statusTag(c)),
            h('div', { class: 'line small' }, `PV ${c.alive ? c.hp : 0}/${st.pv}`), hpBar(c, true),
            h('div', { class: 'line small' }, `XP ${c.xp - lo}/${hi - lo} para o próximo nível`), xpBar(c),
            h('p', { class: 'dex' }, sp.dex))));
        const dis = disobeyChance(c);
        body.append(h('div', { class: 'facts' },
          h('div', {}, h('b', {}, 'Amizade: '), `${c.friendship}/100 · ${friendshipLabel(c.friendship)}`, h('br'),
            h('small', {}, dis > 0 ? `Chance de desobedecer: ${Math.round(dis * 100)}%` : 'Obedece normalmente')),
          h('div', {}, h('b', {}, 'Sequela: '), c.sequela ? `${STAT_NAMES[c.sequela.stat]} −10% (o Posto cura)` : 'nenhuma'),
          h('div', {}, h('b', {}, 'Origem: '), c.origin === 'companheiro' ? 'primeiro companheiro' : c.origin === 'selvagem' ? 'capturado na natureza' : c.origin)));
        const tbl = h('table', { class: 'stats' }, h('tr', {}, h('th', {}, ''), h('th', {}, 'Valor'), h('th', {}, 'IV'), h('th', {}, 'EV')));
        for (const s of STATS) tbl.append(h('tr', { class: c.sequela?.stat === s ? 'seq' : '' }, h('td', {}, STAT_NAMES[s]), h('td', {}, st[s]), h('td', {}, c.iv[s]), h('td', {}, c.ev[s])));
        body.append(tbl);
        const mv = h('div', { class: 'moves' });
        for (const m of c.moves) {
          const d = MOVES[m.id];
          mv.append(h('div', { class: 'move', style: `border-color:${TYPES[d.type].color}` },
            h('b', {}, d.name), h('span', {}, `${TYPES[d.type].name} · ${d.cat === 'fis' ? 'Físico' : 'Especial'} · Poder ${d.power} · Prec ${d.acc} · Usos ${m.pp}/${d.pp}`), h('small', {}, d.desc)));
        }
        body.append(mv);
        if (index !== null && index > 0 && !g.battle) {
          body.append(h('button', { class: 'btn', onclick: () => {
            const ids = g.state.party; const [id] = ids.splice(index, 1); ids.unshift(id);
            sfx('confirm'); g.onPartyChanged(); close(null);
          } }, 'Colocar à frente da equipe'));
        }
      },
    });
  }

  // ---------- Mochila ----------
  bag({ mode = 'field' } = {}) {
    const g = this.game;
    return this.panel({
      title: 'Mochila',
      build: (body, close, refresh) => {
        body.append(h('div', { class: 'money' }, `Moedas: ${g.state.player.money}`));
        const inv = g.state.inventory;
        const ids = Object.keys(inv).filter((k) => inv[k] > 0);
        const order = ['capture', 'heal', 'food', 'tool', 'key', 'material'];
        ids.sort((a, b) => order.indexOf(ITEMS[a].kind) - order.indexOf(ITEMS[b].kind));
        if (!ids.length) body.append(h('p', { class: 'empty' }, 'A mochila está vazia.'));
        for (const id of ids) {
          const it = ITEMS[id];
          const usable = mode === 'battle' ? ['capture', 'heal'].includes(it.kind) : it.kind === 'heal';
          body.append(h('button', { class: `row item ${usable ? '' : 'muted'}`, onclick: async () => {
            if (!usable) { sfx('select'); g.ui.toast(it.desc, 2600); return; }
            if (mode === 'battle') { sfx('confirm'); close({ item: id }); return; }
            const idx = await this.party({ mode: 'item', title: `Usar ${it.name} em quem?`, item: id });
            if (idx === null) return;
            const c = partyList(g.state)[idx];
            c.hp = Math.min(maxHp(c), c.hp + it.heal);
            addItem(g.state, id, -1);
            sfx('heal');
            g.ui.toast(`${displayName(c)} recuperou PV.`);
            g.onPartyChanged();
            refresh();
          } },
          h('div', { class: 'grow' }, h('div', { class: 'line' }, h('b', {}, it.name), h('span', { class: 'qty' }, `×${inv[id]}`)), h('small', {}, it.desc))));
        }
      },
    });
  }

  // ---------- Computador de reservas ----------
  pc() {
    const g = this.game;
    return this.panel({
      title: 'Computador de reservas', cls: 'wide',
      build: (body, close, refresh) => {
        const s = g.state;
        const col = (title, list, action) => {
          const d = h('div', { class: 'pc-col' }, h('h4', {}, title));
          if (!list.length) d.append(h('p', { class: 'empty' }, 'Vazio.'));
          for (const c of list) d.append(h('button', { class: 'row creature compact', onclick: () => action(c) },
            icon(c.sp, 22, 1.5), h('div', { class: 'grow' }, h('div', { class: 'line' }, h('b', {}, displayName(c)), h('span', { class: 'lv' }, `Nv ${c.level}`), statusTag(c)), hpBar(c))));
          return d;
        };
        const deposit = (c) => {
          const others = partyList(s).filter((x) => x !== c && x.alive);
          if (!others.length) { sfx('cancel'); g.ui.toast('Mantenha ao menos uma criatura viva com você.'); return; }
          s.party = s.party.filter((id) => id !== c.id); s.reserve.push(c.id);
          sfx('confirm'); g.onPartyChanged(); refresh();
        };
        const withdraw = (c) => {
          if (s.party.length >= 6) { sfx('cancel'); g.ui.toast('A equipe já tem seis criaturas.'); return; }
          s.reserve = s.reserve.filter((id) => id !== c.id); s.party.push(c.id);
          sfx('confirm'); g.onPartyChanged(); refresh();
        };
        body.append(h('p', { class: 'hint' }, 'Reservas guardadas não comem e não lutam. Toque para depositar ou retirar.'));
        body.append(h('div', { class: 'pc' }, col(`Equipe (${s.party.length}/6)`, partyList(s), deposit), col(`Reserva (${s.reserve.length})`, reserveList(s), withdraw)));
      },
    });
  }

  // ---------- Venda ----------
  shop(stock) {
    const g = this.game;
    return this.panel({
      title: 'Venda do Ondino', cls: 'wide',
      build: (body, close, refresh) => {
        const s = g.state;
        body.append(h('div', { class: 'money' }, `Moedas: ${s.player.money}`));
        body.append(h('h4', {}, 'Comprar'));
        for (const id of stock) {
          const it = ITEMS[id];
          body.append(h('button', { class: 'row item', onclick: () => {
            if (s.player.money < it.price) { sfx('cancel'); g.ui.toast('Moedas insuficientes.'); return; }
            s.player.money -= it.price; addItem(s, id, 1); sfx('coin'); g.hud.dirty = true; refresh();
          } }, h('div', { class: 'grow' }, h('div', { class: 'line' }, h('b', {}, it.name), h('span', { class: 'qty' }, `${it.price} moedas`), h('span', { class: 'own' }, `tem ${itemCount(s, id)}`)), h('small', {}, it.desc))));
        }
        const mats = Object.keys(s.inventory).filter((k) => ITEMS[k].kind === 'material' && s.inventory[k] > 0);
        body.append(h('h4', {}, 'Vender materiais'));
        if (!mats.length) body.append(h('p', { class: 'empty' }, 'Nenhum material para vender.'));
        for (const id of mats) {
          const it = ITEMS[id];
          body.append(h('button', { class: 'row item', onclick: () => {
            addItem(s, id, -1); s.player.money += it.sell; sfx('coin'); g.hud.dirty = true; refresh();
          } }, h('div', { class: 'grow' }, h('div', { class: 'line' }, h('b', {}, it.name), h('span', { class: 'qty' }, `+${it.sell} moedas`), h('span', { class: 'own' }, `tem ${s.inventory[id]}`)))));
        }
      },
    });
  }

  // ---------- Memorial ----------
  memorial() {
    const g = this.game;
    return this.panel({
      title: 'Companheiros perdidos',
      build: (body) => {
        const list = g.state.memorial.map((id) => g.state.creatures[id]);
        if (!list.length) body.append(h('p', { class: 'empty' }, 'Ninguém foi perdido. Ainda.'));
        for (const c of list) body.append(h('div', { class: 'row creature is-dead' }, icon(c.sp), h('div', { class: 'grow' }, h('b', {}, displayName(c)), h('small', {}, ` Nv ${c.level} · ${c.deathNote || ''}`))));
      },
    });
  }

  // ---------- Menu principal ----------
  async mainMenu() {
    const g = this.game;
    let again = true;
    while (again) {
      again = false;
      const choice = await this.panel({
        title: 'Menu',
        build: (body, close) => {
          const s = g.state, ps = playerStats(s);
          body.append(h('div', { class: 'trainer' },
            h('b', {}, s.player.name), h('span', {}, ` · Nv ${ps.level}`), h('br'),
            h('small', {}, `${clockText(s.clock)} · Reputação ${s.rep.toFixed(1)} · ${s.player.money} moedas`)));
          const items = [['party', 'Equipe'], ['bag', 'Mochila'], ['memorial', 'Memorial'], ['save', 'Salvar o jogo'], ['sound', `Som: ${soundOn() ? 'ligado' : 'desligado'}`]];
          for (const [k, label] of items) body.append(h('button', { class: 'btn menu-btn', onclick: () => { sfx('confirm'); close(k); } }, label));
        },
      });
      if (choice === 'party') { await this.party({ mode: 'view' }); again = true; }
      if (choice === 'bag') { await this.bag({ mode: 'field' }); again = true; }
      if (choice === 'memorial') { await this.memorial(); again = true; }
      if (choice === 'save') { g.save(true); }
      if (choice === 'sound') { setSound(!soundOn()); g.state.settings.sound = soundOn(); again = true; }
    }
  }

  // ---------- Nome ----------
  askName(question = 'Como você se chama?') {
    return new Promise((resolve) => {
      const g = this.game;
      const input = h('input', { type: 'text', maxlength: '12', value: '', placeholder: 'Seu nome', autocomplete: 'off' });
      const ok = () => { const v = input.value.trim(); if (!v) { input.focus(); return; } sfx('confirm'); g.input.popListener(listener); wrap.remove(); this.stack.pop(); resolve(v); };
      const listener = (k) => { if (k === 'a') ok(); };
      const wrap = h('div', { class: 'panel name' },
        h('div', { class: 'panel-body center' },
          h('p', {}, question), input,
          h('button', { class: 'btn', onclick: ok }, 'Confirmar')));
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
      this.root.append(wrap);
      this.stack.push(wrap);
      g.input.pushListener(listener);
      setTimeout(() => input.focus(), 50);
    });
  }

  // ---------- Título ----------
  title(hasSave) {
    return this.panel({
      title: '', cls: 'title', cancel: false,
      build: (body, close) => {
        body.append(h('div', { class: 'logo' }, h('div', { class: 'l1' }, 'RPG de captura'), h('div', { class: 'l2' }, 'de monstros')));
        body.append(h('p', { class: 'sub' }, 'Título provisório · protótipo'));
        if (hasSave) body.append(h('button', { class: 'btn menu-btn', onclick: () => close('continue') }, 'Continuar'));
        body.append(h('button', { class: 'btn menu-btn', onclick: () => close('new') }, 'Novo jogo'));
        body.append(h('p', { class: 'hint' }, 'Teclado: setas/WASD · Z ou Enter = A · X ou Esc = B · M = menu'));
      },
    });
  }

  confirm(text, yes = 'Sim', no = 'Não') {
    return this.panel({
      title: '', cancel: false,
      build: (body, close) => {
        body.append(h('p', {}, text));
        body.append(h('button', { class: 'btn menu-btn', onclick: () => close(true) }, yes));
        body.append(h('button', { class: 'btn menu-btn', onclick: () => close(false) }, no));
      },
    });
  }
}

export { healFull };
