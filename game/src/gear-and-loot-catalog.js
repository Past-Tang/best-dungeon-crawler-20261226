// Weapons, offhand lantern-shields, astral charms, consumables, loot tables, and hero stat aggregation.
export const RARITY_COLORS = {
  common: { label: 'Common', css: 'rarity-common', beamHex: 0xc8d6f0 },
  uncommon: { label: 'Uncommon', css: 'rarity-uncommon', beamHex: 0x2df096 },
  rare: { label: 'Rare', css: 'rarity-rare', beamHex: 0x33e6ff },
  epic: { label: 'Epic', css: 'rarity-epic', beamHex: 0xcb78ff },
  legendary: { label: 'Legendary', css: 'rarity-legendary', beamHex: 0xffcc33 },
  consumable: { label: 'Vial', css: 'rarity-consumable', beamHex: 0xff4d73 },
};

export const WEAPON_ARCHETYPES = {
  sunforged_broadsword: {
    id: 'sunforged_broadsword', name: 'Sunforged Broadsword', shortName: 'Sun Sword', slot: 'weapon', rarity: 'uncommon', glyph: '🗡️',
    attackStyle: 'cleave', baseDamage: 34, arcDeg: 145, range: 3.25, cooldown: 0.34, specialCooldown: 2.8, wardCost: 22,
    knockback: 4.5, critBonus: 0.12, bladeHex: 0xffb338, glowHex: 0xffe484, tagStat: '+34 Cleave',
    specialName: 'Solar Judgement Slam', effectSummary: 'Wide 145° blazing solar cleave arc with heavy stagger knockback.',
  },
  stormglass_glaive: {
    id: 'stormglass_glaive', name: 'Stormglass Twin-Glaive', shortName: 'Storm Glaive', slot: 'weapon', rarity: 'rare', glyph: '⚡',
    attackStyle: 'vortex_chain', baseDamage: 30, arcDeg: 360, range: 3.55, chainTargets: 3, chainRatio: 0.68, cooldown: 0.33,
    specialCooldown: 2.7, wardCost: 24, knockback: 3.2, critBonus: 0.18, bladeHex: 0x2ce8ff, glowHex: 0xc2fbff, tagStat: '+30 · 360° Chain',
    specialName: 'Tempest Lightning Surge', effectSummary: 'Converts strike into a 360° Electric Vortex Spin arcing Chain Lightning to 3 foes.',
  },
  astral_frostfire_staff: {
    id: 'astral_frostfire_staff', name: 'Frostfire Astral Staff', shortName: 'Astral Staff', slot: 'weapon', rarity: 'epic', glyph: '🔮',
    attackStyle: 'tri_bolt', baseDamage: 27, boltCount: 3, spreadDeg: 18, projectileSpeed: 15.8, range: 9.8, cooldown: 0.36,
    specialCooldown: 3.0, wardCost: 25, knockback: 2.3, critBonus: 0.22, bladeHex: 0x66ebff, glowHex: 0xc87eff, tagStat: '3x Astral Bolts',
    specialName: 'Astrolabe Shatter Nova', effectSummary: 'Fires a 3-bolt spread volley of piercing frostfire comets + aimed shatter nova.',
  },
  sunking_halberd: {
    id: 'sunking_halberd', name: 'Sun-King Halberd', shortName: 'Sun Halberd', slot: 'weapon', rarity: 'legendary', glyph: '🔱',
    attackStyle: 'wave_cleave', baseDamage: 48, arcDeg: 185, range: 3.9, projectileSpeed: 13.5, cooldown: 0.35,
    specialCooldown: 2.8, wardCost: 26, knockback: 5.4, critBonus: 0.28, bladeHex: 0xffcc33, glowHex: 0xff5e36, tagStat: 'LEGENDARY · +48',
    specialName: 'Eclipse Supernova', effectSummary: 'Sweeping 185° molten gold cleave that launches a burning solar shockwave.',
  },
};

export const RELIC_AND_ARMOR_ITEMS = {
  sun_lantern_buckler: { id: 'sun_lantern_buckler', name: 'Sun-Lantern Buckler', shortName: 'Sun Buckler', slot: 'offhand', rarity: 'uncommon', glyph: '🛡️', bonusHp: 25, armor: 5, blockChance: 0.14, critBonus: 0, atkBonus: 0, speedBonus: 0, tagStat: '+25 HP · 14% Block', effectSummary: 'Casts warm lantern light and blocks 14% of incoming strikes.' },
  jade_ward_aegis: { id: 'jade_ward_aegis', name: 'Jade Alchemical Aegis', shortName: 'Jade Aegis', slot: 'offhand', rarity: 'rare', glyph: '🔰', bonusHp: 45, armor: 9, blockChance: 0.2, critBonus: 0.04, atkBonus: 4, speedBonus: 0, tagStat: '+45 HP · +9 Armor', effectSummary: 'Reinforced viridian ward-shield reducing acid and slam damage.' },
  prism_mirror_targe: { id: 'prism_mirror_targe', name: 'Prism Mirror Targe', shortName: 'Prism Targe', slot: 'offhand', rarity: 'epic', glyph: '💠', bonusHp: 38, armor: 7, blockChance: 0.22, critBonus: 0.1, atkBonus: 7, speedBonus: 0.05, tagStat: '+10% Crit · 22% Blk', effectSummary: 'Refracts astral ward energy into +10% critical strike chance.' },
  vanguard_mantle: { id: 'vanguard_mantle', name: 'Vanguard Cobalt Mantle', shortName: 'Cobalt Mantle', slot: 'charm', rarity: 'uncommon', glyph: '🧥', bonusHp: 20, armor: 3, blockChance: 0, critBonus: 0.06, atkBonus: 3, speedBonus: 0.08, tagStat: '+20 HP · +8% Spd', effectSummary: 'Woven astrolabe mantle granting swift footwork and vitality.' },
  astrolabe_crit_signet: { id: 'astrolabe_crit_signet', name: 'Astrolabe Crit Signet', shortName: 'Crit Signet', slot: 'charm', rarity: 'rare', glyph: '💍', bonusHp: 18, armor: 3, blockChance: 0, critBonus: 0.16, atkBonus: 8, speedBonus: 0.06, tagStat: '+16% Crit · +8 ATK', effectSummary: 'Brass celestial ring aligning strikes for lethal critical hits.' },
  emberheart_cuirass: { id: 'emberheart_cuirass', name: 'Emberheart Cuirass', shortName: 'Ember Plate', slot: 'charm', rarity: 'epic', glyph: '⚜️', bonusHp: 62, armor: 12, blockChance: 0.06, critBonus: 0.08, atkBonus: 10, speedBonus: 0.04, tagStat: '+62 HP · +12 Arm', effectSummary: 'Forged furnace breastplate radiating searing ember resilience.' },
  bellking_astral_crown: { id: 'bellking_astral_crown', name: 'Bell-King Astral Seal', shortName: 'Astral Seal', slot: 'charm', rarity: 'legendary', glyph: '👑', bonusHp: 80, armor: 14, blockChance: 0.1, critBonus: 0.18, atkBonus: 16, speedBonus: 0.1, tagStat: 'LEGENDARY · +16 ATK', effectSummary: 'Royal colossus crest amplifying all weapon arcs and vitality.' },
};

export const CONSUMABLE_CATALOG = {
  ruby_sun_vial: { id: 'ruby_sun_vial', name: 'Ruby Sun-Vial', shortName: 'Ruby Vial', slot: 'consumable', rarity: 'consumable', glyph: '🧪', healHp: 65, restoreWard: 35, tagStat: '+65 HP Flask', effectSummary: 'Alchemical ruby draught restoring 65 HP and 35 Astral Ward.' },
  gold_coin_cache: { id: 'gold_coin_cache', name: 'Astrolabe Gold', shortName: 'Gold Pile', slot: 'gold', rarity: 'legendary', glyph: '🪙', goldAmount: 42, tagStat: '+42 Gold', effectSummary: 'Minted sun-brass coins recovered from the sunken vaults.' },
};

let nextItemUid = 1;
export function resetItemUidCounter() { nextItemUid = 1; }

export function createCatalogItem(itemId, floorLevel = 1, extraGold = 0) {
  const base = WEAPON_ARCHETYPES[itemId] || RELIC_AND_ARMOR_ITEMS[itemId] || CONSUMABLE_CATALOG[itemId];
  if (!base) throw new Error(`Unknown catalog item: ${itemId}`);
  const scaleBonus = Math.max(0, floorLevel - 1);
  const copy = { ...base, uid: `item_${nextItemUid++}`, floorLevel };
  if (copy.slot === 'weapon') {
    copy.baseDamage = Math.round(base.baseDamage + scaleBonus * 5);
    copy.tagStat = copy.rarity === 'legendary' ? `LEGENDARY · +${copy.baseDamage}`
      : copy.attackStyle === 'vortex_chain' ? `+${copy.baseDamage} · Chain Arc`
      : copy.attackStyle === 'tri_bolt' ? `+${copy.baseDamage} · 3x Bolt` : `+${copy.baseDamage} Cleave`;
  } else if (copy.slot === 'gold') {
    copy.goldAmount = (base.goldAmount || 36) + extraGold + scaleBonus * 14;
    copy.tagStat = `+${copy.goldAmount} Gold`;
  }
  return copy;
}

export function rollFloorLootDrop(rng, floorNumber = 1, sourceKind = 'monster') {
  if (sourceKind === 'barrel') {
    return rng.chance(0.45) ? createCatalogItem('ruby_sun_vial', floorNumber) : createCatalogItem('gold_coin_cache', floorNumber, rng.int(4, 24));
  }
  if (sourceKind === 'boss') return createCatalogItem('sunking_halberd', floorNumber);
  if (sourceKind === 'reliquary') {
    const pool = floorNumber === 1 ? ['stormglass_glaive', 'astral_frostfire_staff', 'astrolabe_crit_signet']
      : floorNumber === 2 ? ['astral_frostfire_staff', 'emberheart_cuirass', 'prism_mirror_targe', 'sunking_halberd']
      : ['sunking_halberd', 'bellking_astral_crown', 'prism_mirror_targe'];
    return createCatalogItem(rng.pick(pool), floorNumber);
  }
  const roll = rng.next();
  if (roll < 0.28) return createCatalogItem('gold_coin_cache', floorNumber, rng.int(8, 32));
  if (roll < 0.5) return createCatalogItem('ruby_sun_vial', floorNumber);
  const gearPool = floorNumber <= 1 ? ['stormglass_glaive', 'astral_frostfire_staff', 'jade_ward_aegis', 'astrolabe_crit_signet']
    : floorNumber === 2 ? ['stormglass_glaive', 'astral_frostfire_staff', 'emberheart_cuirass', 'prism_mirror_targe']
    : ['sunking_halberd', 'bellking_astral_crown', 'emberheart_cuirass', 'prism_mirror_targe'];
  return createCatalogItem(rng.pick(gearPool), floorNumber);
}

export function computeHeroGearStats(equipment) {
  const weapon = equipment.weapon || createCatalogItem('sunforged_broadsword', 1);
  const offhand = equipment.offhand || null;
  const charm = equipment.charm || null;
  const bonusHp = (offhand?.bonusHp || 0) + (charm?.bonusHp || 0);
  const armor = 4 + (offhand?.armor || 0) + (charm?.armor || 0);
  const atkBonus = (offhand?.atkBonus || 0) + (charm?.atkBonus || 0);
  const critChance = Math.min(0.75, 0.1 + (weapon.critBonus || 0) + (offhand?.critBonus || 0) + (charm?.critBonus || 0));
  const blockChance = Math.min(0.45, (offhand?.blockChance || 0) + (charm?.blockChance || 0));
  const speedMult = 1 + (offhand?.speedBonus || 0) + (charm?.speedBonus || 0);
  return { weapon, maxHp: 125 + bonusHp, maxWard: 100, attackPower: weapon.baseDamage + atkBonus, armor, critChance, critMultiplier: 1.65, blockChance, moveSpeed: 6.4 * speedMult };
}
