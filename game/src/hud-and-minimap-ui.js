// Always-visible vitality HUD, explored-floor canvas minimap, 6-slot quick belt, left-side gear drawer, and world overlays.
import { FLOOR_THEMES } from './dungeon-floor-generator.js';
import { worldToScreenOverlay } from './isometric-camera-rig.js';

export function createDungeonHudController(handlers) {
  const els = {
    overlayLayer: document.getElementById('world-overlay-layer'),
    weaponEmblem: document.getElementById('hero-weapon-emblem'),
    floorBadge: document.getElementById('hud-floor-badge'),
    hpFill: document.getElementById('hud-hp-fill'),
    hpText: document.getElementById('hud-hp-text'),
    wardFill: document.getElementById('hud-ward-fill'),
    wardText: document.getElementById('hud-ward-text'),
    goldText: document.getElementById('hud-gold-text'),
    atkText: document.getElementById('hud-atk-text'),
    critText: document.getElementById('hud-crit-text'),
    roomName: document.getElementById('hud-room-name'),
    bossBanner: document.getElementById('hud-boss-banner'),
    bossName: document.getElementById('hud-boss-name'),
    bossPhase: document.getElementById('hud-boss-phase'),
    bossFill: document.getElementById('hud-boss-fill'),
    bossText: document.getElementById('hud-boss-text'),
    objectiveBox: document.getElementById('hud-room-objective'),
    objectiveText: document.getElementById('hud-objective-text'),
    minimapTitle: document.getElementById('minimap-floor-title'),
    minimapProgress: document.getElementById('minimap-room-progress'),
    minimapCanvas: document.getElementById('hud-minimap-canvas'),
    beltSlots: document.getElementById('hud-belt-slots'),
    drawer: document.getElementById('inventory-gear-drawer'),
    drawerCloseBtn: document.getElementById('drawer-close-btn'),
    drawerEquipped: document.getElementById('drawer-equipped-slots'),
    calloutTitle: document.getElementById('drawer-callout-title'),
    calloutDesc: document.getElementById('drawer-callout-desc'),
    bagCount: document.getElementById('drawer-bag-count'),
    backpackGrid: document.getElementById('drawer-backpack-grid'),
    compareBox: document.getElementById('drawer-compare-box'),
    modalBanner: document.getElementById('dungeon-modal-banner'),
    modalEyebrow: document.getElementById('modal-eyebrow'),
    modalHeading: document.getElementById('modal-heading'),
    modalSummary: document.getElementById('modal-summary'),
    modalActionBtn: document.getElementById('modal-action-btn'),
    srStatus: document.getElementById('sr-status'),
  };

  const minimapCtx = els.minimapCanvas.getContext('2d');
  let lastBeltSignature = '';
  let lastDrawerSignature = '';

  els.drawerCloseBtn.addEventListener('click', () => handlers.onToggleDrawer(false));
  els.modalActionBtn.addEventListener('click', () => handlers.onModalAction());

  function setDrawerOpen(open) {
    els.drawer.classList.toggle('hidden', !open);
    lastDrawerSignature = '';
  }

  function showEndModal(kind, summaryText) {
    els.modalBanner.classList.remove('hidden');
    if (kind === 'victory') {
      els.modalEyebrow.textContent = 'SUNKEN ASTROLABE RESTORED';
      els.modalHeading.textContent = 'COLOSSUS VANQUISHED!';
      els.modalActionBtn.textContent = 'NEW EXPEDITION [ENTER]';
    } else {
      els.modalEyebrow.textContent = 'LANTERN EXTINGUISHED';
      els.modalHeading.textContent = 'FALLEN IN THE VAULTS';
      els.modalActionBtn.textContent = 'REKINDLE & RETRY [ENTER]';
    }
    els.modalSummary.textContent = summaryText;
    els.srStatus.textContent = `${els.modalHeading.textContent} ${summaryText}`;
  }

  function hideEndModal() {
    els.modalBanner.classList.add('hidden');
  }

  function renderExploredFloorMinimap(floorGraph, room, hero, monsters, floorLoots) {
    const ctx = minimapCtx;
    const w = els.minimapCanvas.width;
    const h = els.minimapCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle astrolabe grid backdrop
    ctx.fillStyle = '#09101f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(86, 152, 224, 0.14)';
    ctx.lineWidth = 1;
    for (let gx = 24; gx < w; gx += 28) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 22; gy < h; gy += 28) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    const visibleRooms = floorGraph.rooms.filter((r) => r.explored || r.discovered);
    let minGx = Infinity;
    let maxGx = -Infinity;
    let minGy = Infinity;
    let maxGy = -Infinity;
    for (const r of floorGraph.rooms) {
      minGx = Math.min(minGx, r.gx);
      maxGx = Math.max(maxGx, r.gx);
      minGy = Math.min(minGy, r.gy);
      maxGy = Math.max(maxGy, r.gy);
    }

    const stepX = 56;
    const stepY = 34;
    const spanW = (maxGx - minGx) * stepX;
    const spanH = (maxGy - minGy) * stepY;
    const originX = (w - spanW) * 0.5;
    const originY = (h - spanH) * 0.5 + 3;
    const roomCenter = (r) => ({
      cx: originX + (r.gx - minGx) * stepX,
      cy: originY + (r.gy - minGy) * stepY,
    });

    // Draw corridors connecting explored/discovered rooms
    ctx.lineWidth = 5;
    for (const r of visibleRooms) {
      if (!r.explored) continue;
      const a = roomCenter(r);
      for (const door of Object.values(r.doors)) {
        if (door.targetRoomId >= 0) {
          const target = floorGraph.rooms[door.targetRoomId];
          if (target.explored || target.discovered) {
            const b = roomCenter(target);
            ctx.strokeStyle = door.unlocked ? '#46e8a2' : '#cf7844';
            ctx.beginPath();
            ctx.moveTo(a.cx, a.cy);
            ctx.lineTo(b.cx, b.cy);
            ctx.stroke();
          }
        }
      }
    }

    // Draw room nodes
    const boxW = 40;
    const boxH = 24;
    for (const r of visibleRooms) {
      const { cx, cy } = roomCenter(r);
      const isCurrent = r.id === room.id;

      if (isCurrent) {
        ctx.fillStyle = '#243c6e';
        ctx.strokeStyle = '#ffd24d';
        ctx.lineWidth = 2.5;
      } else if (r.explored) {
        ctx.fillStyle = r.cleared ? '#16363a' : '#1b294a';
        ctx.strokeStyle = r.cleared ? '#34e89e' : '#639bff';
        ctx.lineWidth = 1.8;
      } else {
        ctx.fillStyle = 'rgba(24, 34, 62, 0.72)';
        ctx.strokeStyle =
          r.kind === 'reliquary'
            ? '#33e6ff'
            : r.kind === 'shrine'
              ? '#38f59d'
              : r.kind === 'boss'
                ? '#ffcc38'
                : '#8398c4';
        ctx.lineWidth = 1.5;
      }

      ctx.beginPath();
      ctx.roundRect(cx - boxW * 0.5, cy - boxH * 0.5, boxW, boxH, 5);
      ctx.fill();
      ctx.stroke();

      if (isCurrent) {
        // Live entity dots inside current room
        const mapX = (wx) => cx + (wx / room.halfW) * (boxW * 0.38);
        const mapY = (wz) => cy + (wz / room.halfD) * (boxH * 0.36);

        for (const loot of floorLoots) {
          if (loot.collected) continue;
          ctx.fillStyle = '#ffd23f';
          ctx.beginPath();
          ctx.arc(mapX(loot.x), mapY(loot.z), 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const m of monsters) {
          if (!m.alive) continue;
          ctx.fillStyle = m.isBoss ? '#ff9924' : '#ff385c';
          ctx.beginPath();
          ctx.arc(mapX(m.x), mapY(m.z), m.isBoss ? 4.2 : 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        // Hero white directional marker
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(mapX(hero.x), mapY(hero.z), 3.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (r.explored && r.cleared) {
        ctx.fillStyle = '#47f5a5';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', cx, cy + 0.5);
      } else {
        const tag =
          r.kind === 'reliquary'
            ? '⚔'
            : r.kind === 'shrine'
              ? '✦'
              : r.kind === 'boss'
                ? '♛'
                : r.isFloorExit
                  ? '⏬'
                  : '?';
        ctx.fillStyle = r.kind === 'boss' ? '#ffd24d' : '#cfe8ff';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, cx, cy + 0.5);
      }
    }
  }

  function renderInventoryDrawerAndBelt(hero, drawerOpen) {
    const eq = hero.equipment;
    const bagGear = hero.backpack
      .map((item, idx) => ({ item, idx }))
      .filter((entry) => entry.item && entry.item.slot !== 'consumable');

    const beltSig = JSON.stringify({
      w: eq.weapon?.uid,
      o: eq.offhand?.uid,
      c: eq.charm?.uid,
      v: hero.vials,
      b0: bagGear[0]?.item.uid,
      b1: bagGear[1]?.item.uid,
      bc: hero.backpack.length,
      open: drawerOpen,
    });

    if (beltSig !== lastBeltSignature) {
      lastBeltSignature = beltSig;
      const slots = [
        { key: '1', item: eq.weapon, active: true, action: () => handlers.onToggleDrawer() },
        { key: '2', item: eq.offhand, active: true, action: () => handlers.onToggleDrawer() },
        { key: '3', item: eq.charm, active: true, action: () => handlers.onToggleDrawer() },
        {
          key: 'Q',
          glyph: '🧪',
          label: 'Sun-Vial',
          rarity: 'consumable',
          qty: `x${hero.vials}`,
          action: () => handlers.onQuaffVial(),
        },
        {
          key: '4',
          item: bagGear[0]?.item || null,
          action: () => bagGear[0] && handlers.onEquipBagIndex(bagGear[0].idx),
        },
        {
          key: '5',
          item: bagGear[1]?.item || null,
          action: () => bagGear[1] && handlers.onEquipBagIndex(bagGear[1].idx),
        },
        {
          key: 'I',
          glyph: '🎒',
          label: `Bag ${hero.backpack.length}/12`,
          rarity: drawerOpen ? 'legendary' : 'rare',
          active: drawerOpen,
          action: () => handlers.onToggleDrawer(),
        },
      ];

      els.beltSlots.innerHTML = '';
      for (const s of slots) {
        const div = document.createElement('div');
        const rarity = s.item ? s.item.rarity : s.rarity || 'common';
        div.className = `belt-slot rarity-${rarity}${s.active ? ' active-equipped' : ''}`;
        const glyph = s.item ? s.item.glyph : s.glyph || '·';
        const label = s.item ? s.item.shortName : s.label || 'Empty';
        div.innerHTML = `
          <span class="slot-key-badge">${s.key}</span>
          <span class="slot-icon-glyph">${glyph}</span>
          <span class="slot-mini-label">${label}</span>
          ${s.qty ? `<span class="slot-qty-badge">${s.qty}</span>` : ''}
        `;
        div.addEventListener('click', s.action);
        els.beltSlots.appendChild(div);
      }
    }

    if (!drawerOpen) return;

    const drawerSig = JSON.stringify({
      w: eq.weapon?.uid,
      o: eq.offhand?.uid,
      c: eq.charm?.uid,
      bag: hero.backpack.map((b) => b?.uid),
    });
    if (drawerSig === lastDrawerSignature) return;
    lastDrawerSignature = drawerSig;

    const eqCards = [
      { title: 'PRIMARY WEAPON', item: eq.weapon },
      { title: 'OFFHAND RELIC', item: eq.offhand },
      { title: 'ASTRAL CHARM', item: eq.charm },
    ];
    els.drawerEquipped.innerHTML = eqCards
      .map(
        (c) => `
      <div class="equipped-card rarity-${c.item?.rarity || 'common'}">
        <span class="eq-slot-tag">${c.title}</span>
        <div class="eq-item-row"><span>${c.item?.glyph || '·'}</span><span>${c.item?.shortName || 'None'}</span></div>
        <span class="eq-stat-line">${c.item?.tagStat || ''}</span>
      </div>`,
      )
      .join('');

    const wpn = hero.stats.weapon;
    els.calloutTitle.textContent = `GEAR CHANGES FIGHT · ${wpn.name.toUpperCase()}`;
    els.calloutDesc.textContent = `${wpn.effectSummary} Special [R-Click]: ${wpn.specialName}.`;
    els.bagCount.textContent = `${hero.backpack.length} / 12 SLOTS`;

    els.backpackGrid.innerHTML = '';
    for (let i = 0; i < 12; i += 1) {
      const it = hero.backpack[i];
      const cell = document.createElement('div');
      cell.className = `bag-slot${it ? ` rarity-${it.rarity}` : ''}`;
      if (it) {
        cell.innerHTML = `
          <span class="bag-slot-icon">${it.glyph}</span>
          <span class="bag-slot-name">${it.shortName}</span>
          <span class="bag-slot-stat">${it.tagStat}</span>
        `;
        cell.addEventListener('mouseenter', () => {
          els.compareBox.textContent = `${it.name}: ${it.effectSummary} (Click to equip/use)`;
        });
        cell.addEventListener('click', () => handlers.onEquipBagIndex(i));
      } else {
        cell.innerHTML = `<span class="bag-slot-stat" style="opacity:0.35">EMPTY</span>`;
      }
      els.backpackGrid.appendChild(cell);
    }
  }

  function renderWorldOverlays({ cameraRig, roomScene, room, hero, monsters, floorLoots, vfx, drawerOpen }) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const minVisibleX = drawerOpen ? 456 : 16;
    const fragments = [];
    const placedPills = [];

    const avoidOverlapY = (x, rawY) => {
      let y = rawY;
      for (let pass = 0; pass < 3; pass += 1) {
        for (const p of placedPills) {
          if (Math.abs(x - p.x) < 128 && Math.abs(y - p.y) < 25) {
            y = p.y - 26;
          }
        }
      }
      placedPills.push({ x, y });
      return y;
    };

    // Minimal, non-cluttering contextual [E] prompt: ONLY show door/chest/shrine banner when hero is within direct interaction distance!
    const bossActive = monsters.some((m) => m.alive && m.isBoss);
    let shownInteractPrompt = false;
    if (roomScene) {
      if (roomScene.chestFixture && !room.chestOpened) {
        const c = roomScene.chestFixture.data;
        if (Math.hypot(hero.x - c.x, hero.z - c.z) < 2.35) {
          const pos = worldToScreenOverlay(cameraRig, c.x, 1.45, c.z, vw, vh);
          if (pos.visible && pos.x >= minVisibleX) {
            const clampedX = Math.max(minVisibleX + 95, Math.min(vw - 110, pos.x));
            const y = avoidOverlapY(clampedX, pos.y);
            fragments.push(
              `<div class="world-loot-tag rarity-legendary" style="left:${clampedX.toFixed(1)}px;top:${y.toFixed(1)}px">🗝️ [E] OPEN RELIQUARY CHEST</div>`,
            );
            shownInteractPrompt = true;
          }
        }
      }
      if (!shownInteractPrompt && roomScene.shrineFixture && !room.shrineUsed) {
        const s = roomScene.shrineFixture.data;
        if (Math.hypot(hero.x - s.x, hero.z - s.z) < 2.35) {
          const pos = worldToScreenOverlay(cameraRig, s.x, 1.85, s.z, vw, vh);
          if (pos.visible && pos.x >= minVisibleX) {
            const clampedX = Math.max(minVisibleX + 95, Math.min(vw - 115, pos.x));
            const y = avoidOverlapY(clampedX, pos.y);
            fragments.push(
              `<div class="world-door-banner" style="left:${clampedX.toFixed(1)}px;top:${y.toFixed(1)}px">✦ [E] DRINK ALCHEMICAL SHRINE</div>`,
            );
            shownInteractPrompt = true;
          }
        }
      }
      if (!shownInteractPrompt) {
        for (const df of roomScene.doorFixtures) {
          const unlocked = df.door.unlocked || room.cleared;
          if (!unlocked) continue;
          if (Math.hypot(hero.x - df.interactPos.x, hero.z - df.interactPos.z) < 2.15) {
            const pos = worldToScreenOverlay(cameraRig, df.worldPos.x, df.worldPos.y, df.worldPos.z, vw, vh);
            if (pos.visible && pos.x >= minVisibleX && pos.x <= vw - 20) {
              const clampedX = Math.max(minVisibleX + 95, Math.min(vw - 112, pos.x));
              const y = avoidOverlapY(clampedX, Math.max(68, pos.y));
              fragments.push(
                `<div class="world-door-banner" style="left:${clampedX.toFixed(1)}px;top:${y.toFixed(1)}px">${df.door.rewardIcon} [E] ENTER ${df.door.rewardLabel}</div>`,
              );
              shownInteractPrompt = true;
              break;
            }
          }
        }
      }
    }

    // Show AT MOST ONE sleek [E] floor-loot tooltip (on the single priority/nearest gear drop), letting 3D loot meshes & rarity beams shine!
    let bestLoot = null;
    let bestScore = Infinity;
    for (const loot of floorLoots) {
      if (loot.collected || loot.item.slot === 'gold') continue;
      const d = Math.hypot(hero.x - loot.x, hero.z - loot.z);
      if (d > 4.6) continue;
      const gearBias = loot.item.rarity === 'legendary' ? -2.2 : loot.item.slot === 'consumable' ? 1.4 : -0.8;
      if (d + gearBias < bestScore) {
        bestScore = d + gearBias;
        bestLoot = loot;
      }
    }
    if (bestLoot) {
      const pos = worldToScreenOverlay(cameraRig, bestLoot.x, 1.38, bestLoot.z, vw, vh);
      if (pos.visible && pos.x >= minVisibleX && pos.x <= vw - 16 && pos.y >= 34 && pos.y <= vh - 80) {
        const clampedX = Math.max(minVisibleX + 92, Math.min(vw - 108, pos.x));
        const y = avoidOverlapY(clampedX, pos.y);
        fragments.push(
          `<div class="world-loot-tag ${bestLoot.rarityCss}" style="left:${clampedX.toFixed(1)}px;top:${y.toFixed(1)}px">[E] ${bestLoot.item.shortName} · ${bestLoot.item.tagStat}</div>`,
        );
      }
    }

    // Overhead Monster Health Bars (for non-boss monsters)
    for (const m of monsters) {
      if (!m.alive || m.isBoss) continue;
      const pos = worldToScreenOverlay(cameraRig, m.x, m.hpBarHeight, m.z, vw, vh);
      if (!pos.visible || pos.x < minVisibleX || pos.x > vw - 16) continue;
      const pct = Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100));
      fragments.push(
        `<div class="world-monster-hp${m.isElite ? ' elite-bar' : ''}" style="left:${pos.x.toFixed(1)}px;top:${pos.y.toFixed(1)}px"><div class="world-monster-hp-fill" style="width:${pct.toFixed(1)}%"></div></div>`,
      );
    }

    // Floating Damage & Crit Numbers
    const minDmgY = bossActive ? 104 : 46;
    for (const ft of vfx.floatingTexts) {
      const pos = worldToScreenOverlay(cameraRig, ft.x, ft.y, ft.z, vw, vh);
      if (!pos.visible || pos.x < minVisibleX) continue;
      const safeY = Math.max(minDmgY, pos.y);
      const alpha = Math.max(0, 1 - Math.pow(ft.age / ft.ttl, 2));
      fragments.push(
        `<div class="world-dmg-pop ${ft.cssClass}" style="left:${pos.x.toFixed(1)}px;top:${safeY.toFixed(1)}px;opacity:${alpha.toFixed(2)}">${ft.text}</div>`,
      );
    }

    els.overlayLayer.innerHTML = fragments.join('');
  }

  function updateHud(state) {
    const { floorGraph, room, roomScene, hero, monsters, floorLoots, vfx, cameraRig, drawerOpen } = state;
    const theme = FLOOR_THEMES[floorGraph.floorNumber] || FLOOR_THEMES[1];
    const exploredCount = floorGraph.rooms.filter((r) => r.explored).length;

    els.weaponEmblem.textContent = hero.stats.weapon.glyph;
    els.floorBadge.textContent = `FLOOR ${theme.roman} · ROOM ${room.id + 1}/${floorGraph.rooms.length}`;

    const hpPct = Math.max(0, Math.min(100, (hero.hp / hero.maxHp) * 100));
    els.hpFill.style.width = `${hpPct.toFixed(1)}%`;
    els.hpText.textContent = `${Math.ceil(hero.hp)} / ${hero.maxHp} HP`;

    const wardPct = Math.max(0, Math.min(100, (hero.ward / hero.maxWard) * 100));
    els.wardFill.style.width = `${wardPct.toFixed(1)}%`;
    els.wardText.textContent = `${Math.floor(hero.ward)} / ${hero.maxWard} WARD`;

    els.goldText.textContent = `🪙 ${hero.gold} G`;
    els.atkText.textContent = `⚔ ${hero.stats.attackPower} ATK`;
    els.critText.textContent = `✦ ${Math.round(hero.stats.critChance * 100)}% CRIT`;
    els.roomName.textContent = room.title;

    // Boss Health Banner vs Room Objective Pill
    const boss = monsters.find((m) => m.alive && m.isBoss);
    if (boss) {
      els.bossBanner.classList.remove('hidden');
      els.objectiveBox.classList.add('hidden');
      els.bossName.textContent = boss.name;
      els.bossPhase.textContent =
        boss.phase === 3 ? 'PHASE III · ECLIPSE FURY' : boss.phase === 2 ? 'PHASE II · RESONANCE' : 'PHASE I · AWAKENED';
      els.bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100).toFixed(1)}%`;
      els.bossText.textContent = `${Math.ceil(boss.hp).toLocaleString('en-US')} / ${boss.maxHp.toLocaleString('en-US')} HP`;
    } else {
      els.bossBanner.classList.add('hidden');
      els.objectiveBox.classList.remove('hidden');
      const aliveFoes = monsters.filter((m) => m.alive).length;
      if (aliveFoes > 0) {
        els.objectiveText.textContent = `⚔ Slay ${aliveFoes} Vault ${aliveFoes === 1 ? 'Foe' : 'Foes'} to Unseal Next Door`;
      } else if (room.kind === 'reliquary' && !room.chestOpened) {
        els.objectiveText.textContent = '🗝️ Press [E] by the Gilded Reliquary Chest to Claim Rare Gear';
      } else {
        els.objectiveText.textContent = '✦ Chamber Cleared · Loot Relics [E] or Choose an Unsealed Door';
      }
    }

    els.minimapTitle.textContent = `FLOOR ${theme.roman} · ${theme.shortTitle}`;
    els.minimapProgress.textContent = `${exploredCount}/${floorGraph.rooms.length} EXPLORED`;

    renderExploredFloorMinimap(floorGraph, room, hero, monsters, floorLoots);
    renderInventoryDrawerAndBelt(hero, drawerOpen);
    renderWorldOverlays({ cameraRig, roomScene, room, hero, monsters, floorLoots, vfx, drawerOpen });
  }

  return {
    updateHud,
    setDrawerOpen,
    showEndModal,
    hideEndModal,
  };
}
