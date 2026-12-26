// Boot, Three.js WebGL setup, keyboard+mouse bindings, fixed-timestep simulation loop, room transitions, and ?shot= staging.
import * as THREE from '../vendor/three.min.js';
import { createSeededRng } from './seeded-rng.js';
import { createCatalogItem, resetItemUidCounter, rollFloorLootDrop } from './gear-and-loot-catalog.js';
import {
  generateDungeonFloorGraph,
  getEntrySpawnForDirection,
  unlockConnectedRoomDoors,
} from './dungeon-floor-generator.js';
import {
  createIsometricCameraRig,
  getCameraPlanarAxes,
  projectAimRayToFloor,
  resizeCameraRig,
  updateCameraFollowAndShake,
} from './isometric-camera-rig.js';
import {
  buildTorchlitRoomScene,
  disposeTorchlitRoomScene,
  setNextDoorPortalState,
  updateFlickeringBraziers,
} from './torchlight-room-builder.js';
import {
  animateHeroLocomotionAndSwing,
  createHeroMeshRig,
  syncHeroEquippedWeaponMesh,
} from './hero-character-rig.js';
import {
  castWeaponSpecialSkill,
  createInitialHeroState,
  performAimedWeaponAttack,
  quaffSunVialFlask,
  refreshHeroDerivedStats,
  triggerHeroDashRoll,
  updateHeroMovementAndDash,
} from './hero-combat-controller.js';
import {
  resetMonsterIdCounter,
  spawnMonsterInstance,
  spawnRoomMonsterPack,
} from './monster-bestiary.js';
import { updateMonstersAndTelegraphs } from './monster-ai-director.js';
import {
  clearRoomFloorLootMeshes,
  equipInventorySlotItem,
  pickupOrEquipNearestLoot,
  spawnFloorLootEntity,
  updateFloorLootBeams,
} from './floor-loot-and-inventory.js';
import { createCombatVfxManager, createDungeonAudioSynth } from './combat-vfx-and-audio.js';
import { createDungeonHudController } from './hud-and-minimap-ui.js';
import { stageDeterministicScreenshot } from './deterministic-shot-scenes.js';

const FIXED_STEP = 1 / 60;
const MAX_FRAME_DELTA = 0.25;

export function bootEmbervaultGame() {
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const parsedSeed = Number.parseInt(params.get('seed') ?? '', 10);
  const baseSeed = Number.isInteger(parsedSeed) ? parsedSeed : 20261226;

  const canvas = document.getElementById('dungeon-canvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: Boolean(shotName),
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;

  const scene = new THREE.Scene();
  const cameraRig = createIsometricCameraRig(window.innerWidth, window.innerHeight);
  const audio = createDungeonAudioSynth();

  const state = {
    seed: baseSeed,
    rng: createSeededRng(baseSeed),
    simTime: 0,
    floorGraph: null,
    room: null,
    roomScene: null,
    hero: null,
    heroRig: null,
    monsters: [],
    floorLoots: [],
    aimPoint: { x: 0, z: 0 },
    pointerNdc: { x: 0.15, y: 0.12 },
    pointerMoved: false,
    drawerOpen: false,
    modalState: null,
  };

  let vfx = createCombatVfxManager(scene, state.rng);
  state.heroRig = createHeroMeshRig(scene);

  const hud = createDungeonHudController({
    onToggleDrawer: (forced) => {
      state.drawerOpen = typeof forced === 'boolean' ? forced : !state.drawerOpen;
      hud.setDrawerOpen(state.drawerOpen);
    },
    onEquipBagIndex: (idx) => {
      equipInventorySlotItem(state.hero, state.heroRig, idx, vfx, audio);
    },
    onQuaffVial: () => {
      quaffSunVialFlask(state.hero, vfx, audio);
    },
    onModalAction: () => {
      startNewExpedition(state.seed + 7);
    },
  });

  function cleanupMonsters() {
    for (const m of state.monsters) {
      scene.remove(m.rig.root);
    }
    state.monsters.length = 0;
  }

  function handleMonsterKilled(monster) {
    state.hero.kills += 1;

    // Large Verdant Plague-Slime splits into two agile mini-slimes!
    if (monster.kind === 'plague_slime' && !monster.isMiniSlime) {
      for (const offset of [-0.55, 0.55]) {
        const mini = spawnMonsterInstance(
          scene,
          'plague_slime',
          monster.x + offset,
          monster.z + 0.25,
          state.floorGraph.floorNumber,
          0.66,
        );
        state.monsters.push(mini);
      }
    }

    scene.remove(monster.rig.root);

    // Loot drop rolls on the dungeon floor
    if (monster.isBoss) {
      spawnFloorLootEntity(
        scene,
        state.floorLoots,
        createCatalogItem('bellking_astral_crown', 3),
        monster.x - 0.9,
        monster.z + 0.6,
      );
      spawnFloorLootEntity(
        scene,
        state.floorLoots,
        createCatalogItem('gold_coin_cache', 3, 140),
        monster.x + 0.9,
        monster.z + 0.6,
      );
    } else if (monster.isElite || state.rng.chance(0.58)) {
      const drop = rollFloorLootDrop(state.rng, state.floorGraph.floorNumber, 'monster');
      spawnFloorLootEntity(scene, state.floorLoots, drop, monster.x, monster.z);
    }

    // Check if room is now cleared -> unseal all Next-Room Doors!
    const remaining = state.monsters.filter((m) => m.alive).length;
    if (remaining === 0 && !state.room.cleared) {
      unlockConnectedRoomDoors(state.floorGraph, state.room);
      setNextDoorPortalState(state.roomScene, state.room);
      audio.playDoorUnseal();
      vfx.spawnFloatingDamageText(state.hero.x, 2.2, state.hero.z, 'CHAMBER CLEARED · DOORS UNSEALED!', 'dmg-heal');

      if (state.room.isBossRoom) {
        state.modalState = 'victory';
        hud.showEndModal(
          'victory',
          `Solenne shattered Vaelgor, The Brass Bell-Colossus! Vanquished ${state.hero.kills} vault foes and claimed ${state.hero.gold} Gold.`,
        );
      }
    }
  }

  function enterRoom(roomId, enteredFromDir = null) {
    if (state.room) {
      state.room.savedLoot = clearRoomFloorLootMeshes(scene, state.floorLoots);
    } else {
      clearRoomFloorLootMeshes(scene, state.floorLoots);
    }
    cleanupMonsters();
    vfx.clearTransientRoomVfx();
    disposeTorchlitRoomScene(scene, state.roomScene);

    state.floorGraph.currentRoomId = roomId;
    const room = state.floorGraph.rooms[roomId];
    room.explored = true;
    room.discovered = true;
    state.room = room;
    state.roomScene = buildTorchlitRoomScene(scene, room, state.floorGraph.floorNumber);

    if (enteredFromDir) {
      const spawn = getEntrySpawnForDirection(room, enteredFromDir);
      state.hero.x = spawn.x;
      state.hero.z = spawn.z;
    } else {
      state.hero.x = 0;
      state.hero.z = 2.95;
    }
    state.aimPoint = { x: state.hero.x, z: state.hero.z - 2.2 };

    // Restore saved loot or seed signature room floor loot so every chamber rewards exploration
    if (room.savedLoot && room.savedLoot.length > 0) {
      for (const saved of room.savedLoot) {
        spawnFloorLootEntity(scene, state.floorLoots, saved.item, saved.x, saved.z);
      }
      room.savedLoot = [];
    } else if (room.id === 0 && state.floorGraph.floorNumber === 1) {
      // Starting chamber offers an immediate glowing floor weapon + gold cache right in view!
      spawnFloorLootEntity(
        scene,
        state.floorLoots,
        createCatalogItem('stormglass_glaive', 1),
        -2.75,
        1.45,
      );
      spawnFloorLootEntity(
        scene,
        state.floorLoots,
        createCatalogItem('gold_coin_cache', 1, 8),
        2.55,
        1.65,
      );
    }

    state.monsters = spawnRoomMonsterPack(scene, room, state.floorGraph.floorNumber);
    if (state.monsters.length === 0) {
      unlockConnectedRoomDoors(state.floorGraph, room);
    }
    setNextDoorPortalState(state.roomScene, room);
    updateCameraFollowAndShake(cameraRig, state.hero, room, FIXED_STEP, state.drawerOpen, true);
  }

  function loadFloorAndRoom(floorNumber, roomId = 0) {
    state.floorGraph = generateDungeonFloorGraph(floorNumber, state.rng);
    enterRoom(roomId, null);
  }

  function startNewExpedition(newSeed) {
    state.seed = newSeed >>> 0;
    state.rng = createSeededRng(state.seed);
    resetItemUidCounter();
    resetMonsterIdCounter();
    vfx.rng = state.rng;
    state.simTime = 0;
    state.modalState = null;
    state.drawerOpen = false;
    hud.hideEndModal();
    hud.setDrawerOpen(false);

    state.hero = createInitialHeroState();
    syncHeroEquippedWeaponMesh(state.heroRig, state.hero.equipment.weapon);
    loadFloorAndRoom(1, 0);
  }

  function tryInteractWithRoomOrLoot() {
    if (!state.hero.alive) return false;

    // 1. Floor loot pickup
    const picked = pickupOrEquipNearestLoot(
      state.hero,
      state.heroRig,
      state.floorLoots,
      scene,
      vfx,
      audio,
    );
    if (picked) return true;

    // 2. Reliquary Treasure Chest
    if (state.roomScene?.chestFixture && !state.room.chestOpened) {
      const c = state.roomScene.chestFixture.data;
      if (Math.hypot(state.hero.x - c.x, state.hero.z - c.z) < 2.5) {
        state.room.chestOpened = true;
        state.roomScene.chestFixture.lidPivot.rotation.x = -1.1;
        const weaponDrop =
          state.floorGraph.floorNumber === 1
            ? createCatalogItem('astral_frostfire_staff', 1)
            : createCatalogItem('sunking_halberd', state.floorGraph.floorNumber);
        const relicDrop = rollFloorLootDrop(state.rng, state.floorGraph.floorNumber, 'reliquary');
        spawnFloorLootEntity(scene, state.floorLoots, weaponDrop, c.x - 1.15, c.z + 1.35);
        spawnFloorLootEntity(scene, state.floorLoots, relicDrop, c.x + 1.15, c.z + 1.35);
        spawnFloorLootEntity(
          scene,
          state.floorLoots,
          createCatalogItem('ruby_sun_vial', state.floorGraph.floorNumber),
          c.x,
          c.z + 1.75,
        );
        vfx.spawnShockwaveRing(c.x, c.z, 2.6, 0xffcc38, 0.45);
        audio.playDoorUnseal();
        return true;
      }
    }

    // 3. Alchemical Healing Shrine
    if (state.roomScene?.shrineFixture && !state.room.shrineUsed) {
      const s = state.roomScene.shrineFixture.data;
      if (Math.hypot(state.hero.x - s.x, state.hero.z - s.z) < 2.5) {
        state.room.shrineUsed = true;
        state.hero.hp = state.hero.maxHp;
        state.hero.ward = state.hero.maxWard;
        state.hero.vials = Math.min(5, state.hero.vials + 1);
        refreshHeroDerivedStats(state.hero);
        vfx.spawnShockwaveRing(s.x, s.z, 2.8, 0x35f59c, 0.48);
        vfx.spawnFloatingDamageText(state.hero.x, 2.1, state.hero.z, 'SHRINE BLESSING · FULL HP & +1 VIAL!', 'dmg-heal');
        audio.playPotionChime();
        return true;
      }
    }

    // 4. Unlocked Next-Room Door or Floor Descent Gate
    if (state.roomScene) {
      for (const df of state.roomScene.doorFixtures) {
        const unlocked = df.door.unlocked || state.room.cleared;
        if (!unlocked) continue;
        if (Math.hypot(state.hero.x - df.interactPos.x, state.hero.z - df.interactPos.z) < 2.25) {
          if (df.door.isDescentPortal) {
            const nextFloor = Math.min(3, state.floorGraph.floorNumber + 1);
            loadFloorAndRoom(nextFloor, 0);
            vfx.spawnFloatingDamageText(state.hero.x, 2.15, state.hero.z, `DESCENDED TO FLOOR ${nextFloor}!`, 'dmg-crit');
            audio.playDoorUnseal();
          } else if (df.door.targetRoomId >= 0) {
            enterRoom(df.door.targetRoomId, df.door.direction);
            audio.playDashWhoosh();
          }
          return true;
        }
      }
    }
    return false;
  }

  // Keyboard & mouse state
  const keysDown = new Set();
  let primaryAttackHeld = false;

  function computeMoveVector() {
    let rightInput = 0;
    let fwdInput = 0;
    if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) fwdInput += 1;
    if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) fwdInput -= 1;
    if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) rightInput += 1;
    if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) rightInput -= 1;

    const axes = getCameraPlanarAxes(cameraRig);
    return {
      x: axes.forwardX * fwdInput + axes.rightX * rightInput,
      z: axes.forwardZ * fwdInput + axes.rightZ * rightInput,
    };
  }

  function triggerPrimaryAttack() {
    if (state.modalState) return false;
    return performAimedWeaponAttack({
      hero: state.hero,
      aimPoint: state.aimPoint,
      monsters: state.monsters,
      roomScene: state.roomScene,
      vfx,
      audio,
      cameraRig,
      rng: state.rng,
      onPropBroken: (prop) => {
        const drop = rollFloorLootDrop(state.rng, state.floorGraph.floorNumber, 'barrel');
        spawnFloorLootEntity(scene, state.floorLoots, drop, prop.x, prop.z);
      },
      onMonsterKilled: handleMonsterKilled,
    });
  }

  function triggerSpecialSkill() {
    if (state.modalState) return false;
    return castWeaponSpecialSkill({
      hero: state.hero,
      aimPoint: state.aimPoint,
      monsters: state.monsters,
      vfx,
      audio,
      cameraRig,
      onMonsterKilled: handleMonsterKilled,
    });
  }

  function stepSimulationFrame(dt) {
    state.simTime += dt;
    if (state.pointerMoved && !shotName) {
      state.aimPoint = projectAimRayToFloor(cameraRig, state.pointerNdc.x, state.pointerNdc.y, state.hero);
    }
    updateFlickeringBraziers(state.roomScene, state.simTime);
    if (vfx.consumeHitStop(dt)) {
      animateHeroLocomotionAndSwing(state.heroRig, state.hero, state.aimPoint, state.simTime);
      return;
    }

    const moveVec = shotName ? { x: 0, z: 0 } : computeMoveVector();
    updateHeroMovementAndDash(state.hero, moveVec, state.room, state.roomScene, dt, vfx, audio);
    if (primaryAttackHeld) triggerPrimaryAttack();

    updateMonstersAndTelegraphs({
      monsters: state.monsters,
      hero: state.hero,
      room: state.room,
      scene,
      vfx,
      audio,
      dt,
      simTime: state.simTime,
      onPhaseLootDrop: (boss) => {
        spawnFloorLootEntity(
          scene,
          state.floorLoots,
          createCatalogItem('sunking_halberd', 3),
          boss.x + 2.1,
          boss.z + 2.6,
        );
      },
    });

    vfx.updateVfxAndProjectiles({
      dt,
      monsters: state.monsters,
      hero: state.hero,
      room: state.room,
      audio,
      cameraRig,
      onMonsterKilled: handleMonsterKilled,
    });

    updateFloorLootBeams(state.floorLoots, state.hero, scene, state.simTime, vfx, audio);
    animateHeroLocomotionAndSwing(state.heroRig, state.hero, state.aimPoint, state.simTime);
    updateCameraFollowAndShake(cameraRig, state.hero, state.room, dt, state.drawerOpen, false);

    if (!state.hero.alive && !state.modalState) {
      state.modalState = 'defeat';
      hud.showEndModal(
        'defeat',
        `Fell on Floor ${state.floorGraph.floorNumber} (${state.room.title}) after vanquishing ${state.hero.kills} foes.`,
      );
    }
  }

  function renderAll() {
    renderer.render(scene, cameraRig.camera);
    hud.updateHud({
      floorGraph: state.floorGraph,
      room: state.room,
      roomScene: state.roomScene,
      hero: state.hero,
      monsters: state.monsters,
      floorLoots: state.floorLoots,
      vfx,
      cameraRig,
      drawerOpen: state.drawerOpen,
    });
  }

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    resizeCameraRig(cameraRig, window.innerWidth, window.innerHeight);
  });

  startNewExpedition(baseSeed);

  // Expose clean inspection API for automated verification & playtesting
  window.__embervault = {
    state,
    tryInteractWithRoomOrLoot,
    stepSimulationFrame,
    renderAll,
  };

  if (shotName) {
    stageDeterministicScreenshot(shotName, {
      loadFloorAndRoom,
      enterRoom,
      state,
      scene,
      vfx,
      audio,
      cameraRig,
      hud,
      stepWorld: stepSimulationFrame,
    });
    updateCameraFollowAndShake(cameraRig, state.hero, state.room, FIXED_STEP, state.drawerOpen, true);
    let painted = 0;
    const paintShot = () => {
      renderAll();
      painted += 1;
      if (painted < 2) requestAnimationFrame(paintShot);
      else window.__shotReady = true;
    };
    requestAnimationFrame(paintShot);
    return;
  }

  // Interactive keyboard & mouse listeners
  window.addEventListener('pointermove', (ev) => {
    state.pointerNdc.x = (ev.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    state.pointerNdc.y = -(ev.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    state.pointerMoved = true;
  });

  canvas.addEventListener('pointerdown', (ev) => {
    audio.unlockOnGesture();
    state.pointerNdc.x = (ev.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    state.pointerNdc.y = -(ev.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    state.pointerMoved = true;
    state.aimPoint = projectAimRayToFloor(cameraRig, state.pointerNdc.x, state.pointerNdc.y, state.hero);

    if (ev.button === 2) {
      triggerSpecialSkill();
    } else if (ev.button === 0) {
      primaryAttackHeld = true;
      triggerPrimaryAttack();
    }
  });

  window.addEventListener('pointerup', () => {
    primaryAttackHeld = false;
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  window.addEventListener('keydown', (ev) => {
    audio.unlockOnGesture();
    keysDown.add(ev.code);

    if (ev.code === 'Enter' && state.modalState) {
      startNewExpedition(state.seed + 7);
      return;
    }
    if (ev.code === 'KeyI' || ev.code === 'Tab') {
      ev.preventDefault();
      state.drawerOpen = !state.drawerOpen;
      hud.setDrawerOpen(state.drawerOpen);
    } else if (ev.code === 'Space' || ev.code === 'ShiftLeft') {
      ev.preventDefault();
      const mv = computeMoveVector();
      triggerHeroDashRoll(state.hero, mv.x, mv.z, state.aimPoint, vfx, audio);
    } else if (ev.code === 'KeyE') {
      tryInteractWithRoomOrLoot();
    } else if (ev.code === 'KeyQ') {
      quaffSunVialFlask(state.hero, vfx, audio);
    } else if (ev.code === 'KeyR') {
      triggerSpecialSkill();
    } else if (ev.code === 'KeyJ') {
      triggerPrimaryAttack();
    } else if (ev.code === 'Digit4' || ev.code === 'Digit5' || ev.code === 'Digit1' || ev.code === 'Digit2') {
      const firstWeaponIdx = state.hero.backpack.findIndex((it) => it && it.slot === 'weapon');
      if (firstWeaponIdx >= 0) {
        equipInventorySlotItem(state.hero, state.heroRig, firstWeaponIdx, vfx, audio);
      }
    } else if (ev.code === 'KeyM') {
      audio.toggleMute();
    }
  });

  window.addEventListener('keyup', (ev) => {
    keysDown.delete(ev.code);
  });

  let accumulator = 0;
  let lastNow = performance.now();
  function runInteractiveLoop(now) {
    requestAnimationFrame(runInteractiveLoop);
    const elapsed = Math.min(MAX_FRAME_DELTA, (now - lastNow) / 1000);
    lastNow = now;
    accumulator += elapsed;
    while (accumulator >= FIXED_STEP) {
      stepSimulationFrame(FIXED_STEP);
      accumulator -= FIXED_STEP;
    }
    renderAll();
  }
  requestAnimationFrame(runInteractiveLoop);
}

bootEmbervaultGame();
