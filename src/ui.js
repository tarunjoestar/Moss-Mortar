// Moss & Mortar — Cozy Botanical UI, Dialogue (Text-Bleep), Conservatory, Shops, Journal & Settings
window.MM = window.MM || {};

(function () {
  const S = () => window.MM.STRINGS;
  const E = () => window.MM.Engine;
  const St = () => window.MM.State;
  let toastTimer = null;
  let typeTimer = null;

  function el(tag, cls, html) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  function makeIconCanvas(itemId, size = 28) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    c.className = 'item-icon';
    window.MM.Sprites.drawItemIcon(c.getContext('2d'), itemId, 0, 0, size);
    return c;
  }

  function notify(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  function typeText(targetEl, fullText, pitch = 330) {
    clearInterval(typeTimer);
    targetEl.textContent = '';
    let i = 0;
    typeTimer = setInterval(() => {
      if (i >= fullText.length) { clearInterval(typeTimer); return; }
      const ch = fullText[i++];
      targetEl.textContent += ch;
      if (ch.trim()) window.MM.Audio.playBleep(pitch);
    }, 18);
  }

  function updateHud() {
    const st = E().state;
    if (!st) return;
    const season = St().getSeason(st);
    const vit = St().getSoilVitality(st);
    const align = St().getTownAlignment(st);

    document.getElementById('hud-day').textContent = `${S().seasons[season]} · ${S().ui.dayLabel} ${st.day}`;
    document.getElementById('hud-clock').textContent = St().formatTime(st.timeMinutes);
    document.getElementById('hud-weather').textContent = S().weather[st.weather] || st.weather;
    document.getElementById('hud-location').textContent =
      st.mapId === 'mine' ? `${S().maps.mine} (F${st.mineFloor})` : S().maps[st.mapId];
    document.getElementById('hud-gold').textContent = `${st.gold}${S().ui.goldLabel}`;
    document.getElementById('hud-vit').textContent = `Tier ${vit}/4`;
    const alignEl = document.getElementById('hud-align');
    alignEl.textContent = align === 'heritage' ? 'Old Guard' : align === 'progress' ? 'New Wave' : 'Blended';
    alignEl.className = 'tag ' + (align === 'heritage' ? 'heritage' : align === 'progress' ? 'progress' : '');

    const pct = Math.max(0, Math.min(100, (st.energy / st.maxEnergy) * 100));
    document.getElementById('energy-fill').style.width = `${pct}%`;
    document.getElementById('energy-text').textContent = `${Math.round(st.energy)}/${st.maxEnergy}`;

    // Hotbar
    const bar = document.getElementById('hotbar');
    bar.innerHTML = '';
    st.hotbar.forEach((id, idx) => {
      const slot = el('button', 'hotbar-slot' + (st.selectedSlot === idx ? ' active' : ''));
      slot.appendChild(el('span', 'slot-num', String(idx + 1)));
      if (id && window.MM.ITEMS[id]) {
        slot.appendChild(makeIconCanvas(id, 30));
        if (id === 'watering_can') {
          slot.appendChild(el('span', 'slot-qty', `${st.waterLevel}/${st.maxWater}`));
        } else if (window.MM.ITEMS[id].type !== 'tool') {
          slot.appendChild(el('span', 'slot-qty', String(st.inventory[id] || 0)));
        }
        slot.title = `${window.MM.ITEMS[id].name} — ${window.MM.ITEMS[id].desc}`;
      }
      slot.onclick = () => {
        st.selectedSlot = idx;
        window.MM.Audio.playClick();
        updateHud();
      };
      bar.appendChild(slot);
    });
  }

  function closeModal() {
    clearInterval(typeTimer);
    E().modalOpen = false;
    document.getElementById('modal-backdrop').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
  }

  function openModal(type, data = {}) {
    if (type === 'escape') {
      if (E().modalOpen) { closeModal(); return; }
      type = 'settings';
    }
    const body = document.getElementById('modal-body');
    const title = document.getElementById('modal-title');
    body.innerHTML = '';
    E().modalOpen = true;
    document.getElementById('modal-backdrop').classList.remove('hidden');

    const st = E().state;
    const renderers = {
      intro: () => renderIntro(title, body),
      npc: () => renderNpc(title, body, data.npcId),
      shop_herbarium: () => renderShop(title, body, 'herbarium'),
      shop_bakery: () => renderShop(title, body, 'bakery'),
      shop_rail: () => renderShop(title, body, 'rail'),
      shipping_bin: () => renderShippingBin(title, body),
      craft: () => renderCraft(title, body),
      bulletin: () => renderBulletin(title, body),
      wing: () => renderWing(title, body, data.wingId),
      sundial: () => renderSundial(title, body),
      briar_trade: () => renderBriarTrade(title, body),
      radio: () => renderRadio(title, body),
      inventory: () => renderInventory(title, body),
      journal: () => renderJournal(title, body),
      map: () => renderMap(title, body),
      sleep_confirm: () => renderSleepConfirm(title, body),
      sleep_summary: () => renderSleepSummary(title, body),
      settings: () => renderSettings(title, body),
      solstice: () => renderSolstice(title, body)
    };
    if (renderers[type]) renderers[type]();
    else closeModal();
  }

  function renderIntro(title, body) {
    let idx = 0;
    const slides = S().introSlides;
    title.textContent = S().gameTitle + ' — Prelude';
    const box = el('div', 'dialogue-box');
    const speaker = el('div', 'dialogue-speaker');
    const text = el('p', 'dialogue-text');
    const actions = el('div', 'modal-actions');
    const nextBtn = el('button', 'btn primary', 'Next');

    function show() {
      speaker.textContent = slides[idx].speaker;
      typeText(text, slides[idx].body, idx === 1 ? 440 : 300);
      nextBtn.textContent = idx === slides.length - 1 ? S().ui.play : 'Next';
    }
    nextBtn.onclick = () => {
      if (idx < slides.length - 1) { idx++; show(); }
      else {
        E().state.introSeen = true;
        St().saveGame(E().state);
        closeModal();
        notify('Tip: Clear the glowing Deep Root or talk to Dr. Mireille Voss with your Ambered Seed!');
      }
    };
    box.append(speaker, text);
    actions.appendChild(nextBtn);
    body.append(box, actions);
    show();
  }

  function renderNpc(title, body, npcId) {
    const st = E().state;
    const cfg = window.MM.NPCS[npcId];
    const str = S().npcs[npcId];
    title.textContent = str.name;

    // Daily talk heart bump
    if (!st.talkedToday[npcId]) {
      st.talkedToday[npcId] = true;
      st.hearts[npcId] = Math.min(100, (st.hearts[npcId] || 0) + 10);
      window.MM.Audio.playClick();
    }
    const heartsCount = Math.floor((st.hearts[npcId] || 0) / 10);

    body.appendChild(el('div', 'npc-meta', `${str.role} · <b>${'♥'.repeat(heartsCount)}${'♡'.repeat(10 - heartsCount)}</b> (${heartsCount}/10)`));
    body.appendChild(el('p', 'muted', str.bio));

    const box = el('div', 'dialogue-box');
    const text = el('p', 'dialogue-text');
    box.appendChild(text);
    body.appendChild(box);

    const line = heartsCount >= 1 && !st.favorsClaimed[npcId] && ['mireille','toma','cassian','pip'].includes(npcId)
      ? str.heartLines[0]
      : str.greetings[(st.dayCount + heartsCount) % str.greetings.length];
    typeText(text, line, cfg.voicePitch);

    // Special Social Favor keepsake claim!
    const favorWing = window.MM.CONSERVATORY_WINGS.find(w => w.favorNpc === npcId);
    const actions = el('div', 'modal-actions wrap');

    if (favorWing && !st.favorsClaimed[npcId] && heartsCount >= 1) {
      const btn = el('button', 'btn gold', `Accept Keepsake: ${window.MM.ITEMS[favorWing.favorItem].name}`);
      btn.onclick = () => {
        st.favorsClaimed[npcId] = true;
        St().addItem(st, favorWing.favorItem, 1);
        window.MM.Audio.playCoin();
        notify(`Received ${window.MM.ITEMS[favorWing.favorItem].name} for the ${favorWing.name}!`);
        renderNpc(title, body, npcId);
      };
      actions.appendChild(btn);
    }

    // Mireille decodes Ambered Seeds!
    if (npcId === 'mireille') {
      const amt = st.inventory.amber_seed || 0;
      const decodeBtn = el('button', 'btn primary', `${S().ui.decode} (${amt})`);
      decodeBtn.disabled = amt <= 0;
      decodeBtn.onclick = () => {
        if (!St().removeItem(st, 'amber_seed', 1)) return;
        const entry = window.MM.DECODE_ORDER[st.decodedCount % window.MM.DECODE_ORDER.length];
        st.decodedCount += 1;
        st.stats.seedsDecoded += 1;
        St().addItem(st, entry.seed, 2);
        if (!st.fragmentsUnlocked.includes(entry.fragmentId)) {
          st.fragmentsUnlocked.push(entry.fragmentId);
        }
        window.MM.Audio.playWingRestore();
        notify(`Decoded into 2× ${entry.label} Seeds + unlocked a Journal Fragment!`);
        updateHud();
        openModal('npc', { npcId });
      };
      actions.appendChild(decodeBtn);
    }

    // Briar shortcut to Forest Well trades
    if (npcId === 'briar') {
      const tradeBtn = el('button', 'btn primary', 'Open Moss-Sprite Trades');
      tradeBtn.onclick = () => openModal('briar_trade');
      actions.appendChild(tradeBtn);
    }

    // Gift active hotbar item
    const giftBtn = el('button', 'btn', S().ui.gift + ' (Held Item)');
    giftBtn.onclick = () => {
      const held = st.hotbar[st.selectedSlot];
      if (!held || !window.MM.ITEMS[held] || window.MM.ITEMS[held].type === 'tool' || window.MM.ITEMS[held].type === 'keepsake') {
        notify('Select a crop, fish, food, or resource on your hotbar to gift.');
        return;
      }
      if (st.giftedToday[npcId]) { notify('You already gave a gift today.'); return; }
      if (!St().removeItem(st, held, 1)) return;
      st.giftedToday[npcId] = true;
      const fav = cfg.favorite.includes(held);
      const gain = fav ? 22 : cfg.likes.includes(held) ? 14 : 8;
      st.hearts[npcId] = Math.min(100, (st.hearts[npcId] || 0) + gain);
      window.MM.Audio.playHarvest();
      typeText(text, fav ? 'Oh! This is my absolute favorite. Thank you so much!' : 'That\'s thoughtful of you. I\'ll put it to good use.', cfg.voicePitch);
      updateHud();
    };
    actions.appendChild(giftBtn);

    // Faction Dialogue Choice (Quiet Feud!)
    const ch = str.choices && str.choices[0];
    if (ch && !st.choicesMade[npcId]) {
      const choiceWrap = el('div', 'choice-box');
      choiceWrap.appendChild(el('div', 'choice-prompt', ch.prompt));
      ch.options.forEach(opt => {
        const b = el('button', 'btn ' + (opt.track === 'heritage' ? 'heritage' : 'progress'), opt.label);
        b.onclick = () => {
          st.choicesMade[npcId] = opt.track;
          st.reputation[opt.track] += opt.amount;
          window.MM.Audio.playCoin();
          notify(`+${opt.amount} ${opt.track === 'heritage' ? 'Old Guard' : 'New Wave'} reputation!`);
          typeText(text, opt.reply, cfg.voicePitch);
          choiceWrap.remove();
          updateHud();
        };
        choiceWrap.appendChild(b);
      });
      body.appendChild(choiceWrap);
    }

    body.appendChild(actions);
  }

  function renderShop(title, body, kind) {
    const st = E().state;
    const season = St().getSeason(st);
    let items = [];
    if (kind === 'herbarium') {
      title.textContent = 'Voss Herbarium · Seeds & Amber Decoder';
      items = Object.values(window.MM.ITEMS).filter(it => it.type === 'seed' && it.buy && (it.season === season || it.season === 'any'));
      if ((st.inventory.amber_seed || 0) > 0) {
        const banner = el('div', 'card highlight');
        banner.innerHTML = `<span>You have <b>${st.inventory.amber_seed} Ambered Seed(s)</b> to decode!</span>`;
        const btn = el('button', 'btn primary', S().ui.decode);
        btn.onclick = () => openModal('npc', { npcId: 'mireille' });
        banner.appendChild(btn);
        body.appendChild(banner);
      }
    } else if (kind === 'bakery') {
      title.textContent = 'Hearth & Crumb Café · Bakery';
      items = ['hearth_loaf', 'spiced_tart', 'mist_soup'].map(id => window.MM.ITEMS[id]);
    } else {
      title.textContent = 'Rail Spur · Weekend Traveling Market';
      items = ['amber_seed', 'sprinkler', 'aging_barrel', 'sun_lamp', 'lantern_fig', 'star_tulip'].map(id => ({
        ...window.MM.ITEMS[id],
        buy: id === 'amber_seed' ? 140 : id === 'sprinkler' ? 180 : id === 'aging_barrel' ? 210 : id === 'sun_lamp' ? 120 : 220
      }));
    }

    const list = el('div', 'card-list');
    items.forEach(it => {
      const row = el('div', 'card');
      const left = el('div', 'row-flex');
      left.appendChild(makeIconCanvas(it.id, 30));
      left.appendChild(el('div', '', `<b>${it.name}</b><div class="muted small">${it.desc}</div>`));
      const buyBtn = el('button', 'btn primary', `Buy · ${it.buy}g`);
      buyBtn.disabled = st.gold < it.buy;
      buyBtn.onclick = () => {
        if (st.gold < it.buy) { notify(S().ui.outOfStock); return; }
        st.gold -= it.buy;
        St().addItem(st, it.id, 1);
        window.MM.Audio.playCoin();
        updateHud();
        renderShop(title, body, kind);
      };
      row.append(left, buyBtn);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  function renderShippingBin(title, body) {
    const st = E().state;
    title.textContent = 'Estate Shipping Bin';
    body.appendChild(el('p', 'muted', 'Shipped items sell overnight. Higher New Wave reputation & the repaired Rail Spur raise buyer prices!'));
    const list = el('div', 'card-list');
    const sellables = Object.entries(st.inventory).filter(([id]) => window.MM.ITEMS[id] && window.MM.ITEMS[id].sell > 0);
    if (sellables.length === 0) list.appendChild(el('p', 'muted', 'Nothing sellable in your pack right now.'));
    sellables.forEach(([id, qty]) => {
      const it = window.MM.ITEMS[id];
      const row = el('div', 'card');
      const left = el('div', 'row-flex');
      left.appendChild(makeIconCanvas(id, 28));
      left.appendChild(el('div', '', `<b>${it.name}</b> ×${qty}<div class="muted small">${it.sell}g each</div>`));
      const btns = el('div', 'row-flex');
      const b1 = el('button', 'btn', 'Ship 1');
      b1.onclick = () => {
        St().removeItem(st, id, 1);
        st.shippingBin[id] = (st.shippingBin[id] || 0) + 1;
        window.MM.Audio.playClick();
        updateHud();
        openModal('shipping_bin');
      };
      const bAll = el('button', 'btn primary', 'Ship All');
      bAll.onclick = () => {
        St().removeItem(st, id, qty);
        st.shippingBin[id] = (st.shippingBin[id] || 0) + qty;
        window.MM.Audio.playCoin();
        updateHud();
        openModal('shipping_bin');
      };
      btns.append(b1, bAll);
      row.append(left, btns);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  function renderCraft(title, body) {
    const st = E().state;
    title.textContent = 'Craft & Cross-Breeding Bench';
    if (!st.wings.spring.restored) {
      body.appendChild(el('div', 'card warn', S().ui.crossBreedLocked));
    }
    const list = el('div', 'card-list');
    window.MM.CRAFT_RECIPES.forEach(r => {
      const locked = (r.crossbreed && !st.wings.spring.restored) || (r.unlock === 'summer_wing' && !st.wings.summer.restored);
      const can = !locked && Object.entries(r.req).every(([id, q]) => St().hasItem(st, id, q));
      const reqStr = Object.entries(r.req).map(([id, q]) => `${window.MM.ITEMS[id].name} ×${q}`).join(', ');
      const row = el('div', 'card' + (locked ? ' locked' : ''));
      const left = el('div', 'row-flex');
      left.appendChild(makeIconCanvas(r.out, 28));
      left.appendChild(el('div', '', `<b>${window.MM.ITEMS[r.out].name} ×${r.qty}</b><div class="muted small">${r.desc} · Need: ${reqStr}</div>`));
      const btn = el('button', 'btn primary', locked ? 'Locked' : S().ui.craft);
      btn.disabled = !can;
      btn.onclick = () => {
        Object.entries(r.req).forEach(([id, q]) => St().removeItem(st, id, q));
        St().addItem(st, r.out, r.qty);
        window.MM.Audio.playHarvest();
        notify(`Crafted ${r.qty}× ${window.MM.ITEMS[r.out].name}!`);
        updateHud();
        openModal('craft');
      };
      row.append(left, btn);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  function renderBulletin(title, body) {
    const st = E().state;
    title.textContent = 'Oakhaven Bulletin Board · The Quiet Feud';
    const repBar = el('div', 'rep-summary');
    repBar.innerHTML = `<span class="tag heritage">Old Guard: ${st.reputation.heritage}</span> <span class="tag progress">New Wave: ${st.reputation.progress}</span>`;
    body.appendChild(repBar);

    const list = el('div', 'card-list');
    window.MM.BULLETIN_QUESTS.forEach(q => {
      const done = !!st.questsDone[q.id];
      const can = !done && Object.entries(q.req).every(([id, qty]) => St().hasItem(st, id, qty));
      const reqStr = Object.entries(q.req).map(([id, qty]) => `${window.MM.ITEMS[id].name} ×${qty}`).join(', ');
      const row = el('div', 'card');
      row.appendChild(el('div', '', `<b>${q.title}</b> <span class="tag ${q.track}">${q.track === 'heritage' ? 'Old Guard' : 'New Wave'}</span><div class="muted small">${q.text}<br>Need: ${reqStr} · Reward: ${q.gold}g, +${q.rep} rep</div>`));
      const btn = el('button', 'btn primary', done ? 'Completed' : S().ui.complete);
      btn.disabled = !can;
      btn.onclick = () => {
        Object.entries(q.req).forEach(([id, qty]) => St().removeItem(st, id, qty));
        st.gold += q.gold;
        st.reputation[q.track] += q.rep;
        st.questsDone[q.id] = true;
        window.MM.Audio.playCoin();
        notify(`Town shifts toward ${q.track === 'heritage' ? 'Old Guard folklore' : 'New Wave glass & rail'}!`);
        updateHud();
        openModal('bulletin');
      };
      row.appendChild(btn);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  function renderWing(title, body, wingId) {
    const st = E().state;
    const def = window.MM.CONSERVATORY_WINGS.find(w => w.id === wingId);
    const wState = st.wings[wingId];
    title.textContent = def.name;
    body.appendChild(el('div', 'card highlight', `<b>Reward:</b> ${def.reward}`));

    const list = el('div', 'card-list');
    def.reqs.forEach(req => {
      const done = !!wState.donated[req.item];
      const hasMain = St().hasItem(st, req.item, req.qty);
      const hasAlt = req.alt && St().hasItem(st, req.alt, req.qty);
      const label = req.alt
        ? `${window.MM.ITEMS[req.item].name} (or ${window.MM.ITEMS[req.alt].name}) ×${req.qty}`
        : `${window.MM.ITEMS[req.item].name} ×${req.qty}`;
      const row = el('div', 'card');
      const left = el('div', 'row-flex');
      left.appendChild(makeIconCanvas(req.item, 28));
      left.appendChild(el('div', '', `<b>${label}</b>`));
      const btn = el('button', 'btn primary', done ? 'Offered ✓' : S().ui.donate);
      btn.disabled = done || (!hasMain && !hasAlt);
      btn.onclick = () => {
        const payId = hasMain ? req.item : req.alt;
        if (!St().removeItem(st, payId, req.qty)) return;
        wState.donated[req.item] = true;
        window.MM.Audio.playCoin();
        const allDone = def.reqs.every(r => wState.donated[r.item]);
        if (allDone && !wState.restored) {
          wState.restored = true;
          window.MM.Audio.playWingRestore();
          notify(`${S().ui.wingRestored} ${def.name}`);
          if (wingId === 'winter' && !st.solsticeSeen) {
            st.solsticeSeen = true;
            updateHud();
            openModal('solstice');
            return;
          }
        }
        updateHud();
        openModal('wing', { wingId });
      };
      row.append(left, btn);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  function renderSundial(title, body) {
    const st = E().state;
    const vit = St().getSoilVitality(st);
    title.textContent = 'The Mechanical Sundial Tree';
    body.appendChild(el('p', '', `Restored Wings: <b>${vit} / 4</b> · Valley Soil Vitality: <b>Tier ${vit}</b>`));
    const list = el('div', 'card-list');
    window.MM.CONSERVATORY_WINGS.forEach(w => {
      const done = st.wings[w.id].restored;
      const row = el('div', 'card');
      row.appendChild(el('div', '', `<b>${w.name}</b><div class="muted small">${w.reward}</div>`));
      const btn = el('button', 'btn ' + (done ? '' : 'primary'), done ? 'Awakened ✓' : 'Inspect');
      btn.onclick = () => openModal('wing', { wingId: w.id });
      row.appendChild(btn);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  function renderBriarTrade(title, body) {
    const st = E().state;
    title.textContent = 'Briar\'s Moss-Sprite Well Trades';
    body.appendChild(el('p', 'muted', 'Briar trades ancient blueprints and glowing seeds for warm café dishes and preserves!'));
    const list = el('div', 'card-list');
    window.MM.BRIAR_TRADES.forEach(tr => {
      const can = Object.entries(tr.req).every(([id, q]) => St().hasItem(st, id, q));
      const row = el('div', 'card');
      const left = el('div', 'row-flex');
      left.appendChild(makeIconCanvas(tr.out, 28));
      left.appendChild(el('div', '', `<b>${window.MM.ITEMS[tr.out].name}</b><div class="muted small">${tr.desc}</div>`));
      const btn = el('button', 'btn primary', S().ui.trade);
      btn.disabled = !can;
      btn.onclick = () => {
        Object.entries(tr.req).forEach(([id, q]) => St().removeItem(st, id, q));
        St().addItem(st, tr.out, tr.qty);
        st.hearts.briar = Math.min(100, (st.hearts.briar || 0) + 18);
        window.MM.Audio.playWingRestore();
        notify(`Briar giggles and hands you ${window.MM.ITEMS[tr.out].name}!`);
        updateHud();
        openModal('briar_trade');
      };
      row.append(left, btn);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  function renderRadio(title, body) {
    const st = E().state;
    title.textContent = 'Ridge Shortwave Forecast · Pip Hale';
    const box = el('div', 'dialogue-box');
    const text = el('p', 'dialogue-text');
    box.appendChild(text);
    body.appendChild(box);
    const vit = St().getSoilVitality(st);
    const msg = `...kzzzt! Good ${S().seasons[St().getSeason(st)]} day ${st.day}, Oakhaven! Current skies: ${S().weather[st.weather]}. Soil Vitality reads Tier ${vit}/4. ${vit < 4 ? 'Bring keepsakes to the Conservatory wings to wake the Sundial Tree.' : 'All four chimes are singing—watch the sky for Firefly Rain and Meteor Showers!'}`;
    typeText(text, msg, 440);
  }

  function renderInventory(title, body) {
    const st = E().state;
    title.textContent = 'Satchel & Hotbar';
    body.appendChild(el('p', 'muted', 'Click any item below to equip it into your selected hotbar slot.'));
    const grid = el('div', 'inv-grid');
    Object.entries(st.inventory).forEach(([id, qty]) => {
      const it = window.MM.ITEMS[id];
      if (!it) return;
      const card = el('button', 'inv-card');
      card.appendChild(makeIconCanvas(id, 30));
      card.appendChild(el('div', 'inv-name', it.name));
      card.appendChild(el('div', 'inv-qty', it.type === 'tool' ? 'Tool' : `×${qty}`));
      card.title = it.desc;
      card.onclick = () => {
        if (!st.hotbar.includes(id)) st.hotbar[st.selectedSlot] = id;
        else st.selectedSlot = st.hotbar.indexOf(id);
        window.MM.Audio.playClick();
        updateHud();
        closeModal();
      };
      grid.appendChild(card);
    });
    body.appendChild(grid);
  }

  function renderJournal(title, body) {
    const st = E().state;
    title.textContent = 'Valley Journal & Amber Fragments';
    const vit = St().getSoilVitality(st);
    const align = St().getTownAlignment(st);
    body.appendChild(el('div', 'card highlight', `<b>Oakhaven Identity:</b> ${align === 'heritage' ? S().ui.heritageDesc : align === 'progress' ? S().ui.progressDesc : S().ui.blendedDesc}<br><b>Old Guard:</b> ${st.reputation.heritage} · <b>New Wave:</b> ${st.reputation.progress} · <b>Soil Vitality:</b> Tier ${vit}/4`));
    body.appendChild(el('h4', '', 'Decoded Memory Fragments (' + st.fragmentsUnlocked.length + '/4)'));
    const list = el('div', 'card-list');
    S().journalFragments.forEach(f => {
      const unlocked = st.fragmentsUnlocked.includes(f.id);
      list.appendChild(el('div', 'card', unlocked ? `<div><b>${f.title}</b><div class="muted small">${f.text}</div></div>` : `<div class="muted"><b>???</b> — Decode more Ambered Seeds with Dr. Mireille Voss.</div>`));
    });
    body.appendChild(list);
  }

  function renderMap(title, body) {
    title.textContent = 'Oakhaven Valley Map (Click to Fast-Travel)';
    const locs = [
      { id: 'farm', tx: 10, ty: 7, desc: 'Cottage, crop fields, Moss Pond, Shipping Bin' },
      { id: 'town', tx: 14, ty: 10, desc: 'Voss Herbarium, Hearth & Crumb Café, Bulletin Board, Rail Spur' },
      { id: 'conservatory', tx: 11.5, ty: 14, desc: 'Clocktower Atrium, 4 Seasonal Wings & Sundial Tree' },
      { id: 'ridge', tx: 13, ty: 16, desc: 'Pip\'s Radio Tower & Briar\'s Moss-Sprite Forest Well' },
      { id: 'mine', tx: 11, ty: 13.8, floor: 1, desc: 'Root Caves — Ore veins, sap slimes & Ambered Seeds' }
    ];
    const list = el('div', 'card-list');
    locs.forEach(l => {
      const row = el('div', 'card');
      row.appendChild(el('div', '', `<b>${S().maps[l.id]}</b><div class="muted small">${l.desc}</div>`));
      const btn = el('button', 'btn primary', 'Travel');
      btn.onclick = () => { E().switchMap(l.id, l.tx, l.ty, l.floor || 1); closeModal(); };
      row.appendChild(btn);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  function renderSleepConfirm(title, body) {
    title.textContent = 'Brackenroot Cottage';
    body.appendChild(el('p', '', 'Ready to end the day? Your shipped goods will be sold and your valley will auto-save with a previous-day backup.'));
    const actions = el('div', 'modal-actions');
    const sleepBtn = el('button', 'btn primary', S().ui.saveAndSleep);
    sleepBtn.onclick = () => E().sleepNow();
    const cancelBtn = el('button', 'btn', S().ui.cancel);
    cancelBtn.onclick = closeModal;
    actions.append(sleepBtn, cancelBtn);
    body.appendChild(actions);
  }

  function renderSleepSummary(title, body) {
    const sum = E().state.lastShipSummary;
    title.textContent = S().ui.sleepTitle;
    if (sum && sum.rescuedByToma) {
      body.appendChild(el('div', 'card warn', S().ui.sleepRescue));
    }
    if (sum && sum.entries.length > 0) {
      const list = el('div', 'card-list');
      sum.entries.forEach(e => list.appendChild(el('div', 'card', `<span>${e.name} ×${e.qty}</span><b>+${e.earned}g</b>`)));
      body.appendChild(list);
      body.appendChild(el('p', '', `<b>${S().ui.sleepTotal}:</b> ${sum.total}g ${sum.bonusPct > 0 ? `(includes +${sum.bonusPct}% New Wave / Rail buyer bonus!)` : ''}`));
    } else {
      body.appendChild(el('p', 'muted', 'No goods were placed in the Shipping Bin yesterday.'));
    }
    body.appendChild(el('p', 'muted small', S().ui.sleepSaved));
    const btn = el('button', 'btn primary', 'Wake Up');
    btn.onclick = closeModal;
    body.appendChild(btn);
  }

  function renderSolstice(title, body) {
    title.textContent = S().ui.solsticeTitle;
    body.appendChild(el('div', 'card highlight', S().ui.solsticeBody));
    const btn = el('button', 'btn primary', S().ui.keepPlaying);
    btn.onclick = closeModal;
    body.appendChild(btn);
  }

  function renderSettings(title, body) {
    const settings = E().settings;
    title.textContent = S().ui.settings;

    // Day length
    const spdRow = el('div', 'card');
    spdRow.innerHTML = `<span><b>${S().ui.daySpeedLabel}</b></span>`;
    const spdSel = el('select');
    [10, 15, 20].forEach(m => {
      const opt = el('option', '', `${m} min / day`);
      opt.value = m;
      if (settings.dayMinutes === m) opt.selected = true;
      spdSel.appendChild(opt);
    });
    spdSel.onchange = () => { settings.dayMinutes = Number(spdSel.value); St().saveSettings(settings); };
    spdRow.appendChild(spdSel);
    body.appendChild(spdRow);

    // Sound & reduced motion
    const tSound = el('label', 'card toggle-row', `<span>${S().ui.soundLabel}</span><input type="checkbox" ${settings.sound ? 'checked' : ''} />`);
    tSound.querySelector('input').onchange = (e) => { settings.sound = e.target.checked; window.MM.Audio.setEnabled(settings.sound); St().saveSettings(settings); };
    const tMotion = el('label', 'card toggle-row', `<span>${S().ui.reducedMotionLabel}</span><input type="checkbox" ${settings.reducedMotion ? 'checked' : ''} />`);
    tMotion.querySelector('input').onchange = (e) => { settings.reducedMotion = e.target.checked; St().saveSettings(settings); };

    // Graphics Quality Preset & Render Stage preview
    const gfxRow = el('div', 'card');
    gfxRow.innerHTML = '<span><b>Graphics Quality</b> (dynamic resolution)</span>';
    const gfxSel = el('select');
    [['auto','Auto'],['high','High (256px + PCF)'],['eco','Eco (128px + fast)']].forEach(([val, label]) => {
      const opt = el('option', '', label);
      opt.value = val;
      if ((settings.gfxQuality || 'auto') === val) opt.selected = true;
      gfxSel.appendChild(opt);
    });
    gfxSel.onchange = () => { settings.gfxQuality = gfxSel.value; St().saveSettings(settings); };
    gfxRow.appendChild(gfxSel);

    const stageRow = el('div', 'card');
    stageRow.innerHTML = `<span><b>Rendering Upgrade Stage</b> (${settings.renderStage}/12)</span>`;
    const stRange = document.createElement('input');
    stRange.type = 'range'; stRange.min = '1'; stRange.max = '12'; stRange.value = String(settings.renderStage ?? 12);
    stRange.oninput = () => { settings.renderStage = Number(stRange.value); St().saveSettings(settings); stageRow.querySelector('span').innerHTML = `<b>Rendering Upgrade Stage</b> (${settings.renderStage}/12)`; };
    stageRow.appendChild(stRange);

    body.append(tSound, tMotion, gfxRow, stageRow);

    // Save export / import
    const saveActions = el('div', 'modal-actions wrap');
    const saveBtn = el('button', 'btn primary', 'Save Now');
    saveBtn.onclick = () => { St().saveGame(E().state); notify('Valley saved!'); };
    const expBtn = el('button', 'btn', S().ui.exportSave);
    expBtn.onclick = () => {
      const blob = new Blob([JSON.stringify(E().state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `moss-and-mortar-day${E().state.dayCount}.json`;
      a.click();
    };
    const impInput = document.createElement('input');
    impInput.type = 'file';
    impInput.accept = 'application/json';
    impInput.style.display = 'none';
    impInput.onchange = () => {
      const file = impInput.files && impInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const merged = Object.assign(St().createNewState(), parsed);
          St().saveGame(merged, true);
          E().start(merged);
          closeModal();
          notify('Save imported!');
        } catch {
          notify('Invalid save JSON file.');
        }
      };
      reader.readAsText(file);
    };
    const impBtn = el('button', 'btn', S().ui.importSave);
    impBtn.onclick = () => impInput.click();
    const titleBtn = el('button', 'btn', 'Back to Title');
    titleBtn.onclick = () => location.reload();
    saveActions.append(saveBtn, expBtn, impBtn, impInput, titleBtn);
    body.appendChild(saveActions);

    // Key remapping
    body.appendChild(el('h4', '', S().ui.rebindTitle));
    const rebindGrid = el('div', 'rebind-grid');
    Object.entries(settings.keys).forEach(([action, code]) => {
      const b = el('button', 'btn small', `${action}: ${code}`);
      b.onclick = () => {
        b.textContent = `${action}: press key...`;
        E().rebindCb = (newCode) => {
          settings.keys[action] = newCode;
          St().saveSettings(settings);
          openModal('settings');
        };
      };
      rebindGrid.appendChild(b);
    });
    body.appendChild(rebindGrid);
  }

  window.MM.UI = {
    updateHud,
    openModal,
    closeModal,
    notify
  };
})();
