import * as THREE from 'three';
import { COURT, CHIBI_ROSTER, PADDLE_SHOP, CALLOUTS, pickRandom } from '../constants.js';
import { GAME_STATE, CAMERA_MODES } from './GameState.js';
import { createChibiCharacter, disposeChibi } from '../characters/ChibiFactory.js';
import {
  DEFAULT_EQUIPMENT,
  sanitizeEquipment,
  getPaddleModifiers,
  getPaddleSkinDef,
  getDefaultAIEquipment,
} from '../equipment/PaddleCatalog.js';
import { BallController } from '../gameplay/ball/BallController.js';
import { BallPhysics } from '../gameplay/physics/BallPhysics.js';
import { PickleballRules } from '../gameplay/rules/PickleballRules.js';
import { ScoreManager } from '../gameplay/scoring/ScoreManager.js';
import { PlayerController } from '../gameplay/player/PlayerController.js';
import { OpponentAI } from '../ai/OpponentAI.js';
import { VFXManager } from '../world/VFXManager.js';
import { SpriteEffects } from '../world/effects.js';
import { AuraManager } from '../world/AuraManager.js';
import { getAuraDef } from '../equipment/AuraCatalog.js';

export class Game {
  constructor(sceneManager, sound, hud) {
    this.sceneManager = sceneManager;
    this.sound = sound;
    this.hud = hud;

    // Match settings
    this.mode = 'doubles';
    this.difficulty = 'medium';
    this.ruleMode = 'rally7';
    this.selectedCharId = 'joshua'; // Default to Visor Guy (live 2.5D sprite sheet!)
    this.selectedOppId = 'jobert';  // Selectable CPU Opponent!
    this.selectedPaddleId = 'default';
    this.equipment = { ...DEFAULT_EQUIPMENT }; // Phase 4.2: independent paddle type + cosmetic skin
    this.equippedAuraId = null; // Phase 4.5: action-only cosmetic full-body aura
    this.customAppearance = null; // null = use Roster preset; object = modular custom look!
    this.customPlayerName = '';

    // State
    this.state = GAME_STATE.MENU;
    this.prevStateBeforePause = GAME_STATE.PLAYING;
    this.elapsed = 0;
    this.pointPauseTimer = 0;
    this.aiServeTimer = 0;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.shakeAmp = 0;

    // Phase 4.3: Per-match confirmed gameplay telemetry & completion hook
    this.currentMatchId = null;
    this.matchPowerShots = 0;
    this.matchNetCordWins = 0;
    this.netCordInPoint = false;
    this.onMatchComplete = null;

    // Camera
    this.camModeIdx = 0;
    this.courtFlipped = false;

    // Subsystems
    this.score = new ScoreManager();
    this.ball = new BallController(sceneManager.scene);
    this.playerCtrl = new PlayerController(sceneManager.scene);
    this.ai = new OpponentAI();
    this.vfx = new VFXManager(sceneManager.scene);
    this.effects = new SpriteEffects(sceneManager.scene);
    this.auraManager = new AuraManager(sceneManager.scene, this.vfx);
    this.ggDelayTimer = 0;
    this.pendingGameOver = null;
    this.trailSpawnTimer = 0;

    // Entities
    this.players = [];
    this.setupRoster(true);
  }

  get keys() { return this.playerCtrl.keys; }
  get mouseNdc() { return this.playerCtrl.mouseNdc; }
  set mouseActive(v) { this.playerCtrl.mouseActive = v; }
  get touchMove() { return this.playerCtrl.touchMove; }
  get scores() { return this.score.scores; }

  getHuman() {
    return this.players.find((p) => p.isHuman);
  }

  setupRoster(isMenuPreview = false) {
    if (this.auraManager) this.auraManager.disposeAll();
    this.players.forEach((p) => {
      this.sceneManager.scene.remove(p.visual.root);
      disposeChibi(p.visual.root);
    });
    this.players = [];

    const visibleRoster = CHIBI_ROSTER.filter((c) => !c.hidden);
    const chosen = visibleRoster.find((c) => c.id === this.selectedCharId) || visibleRoster[0];
    if (this.selectedCharId !== chosen.id) this.selectedCharId = chosen.id;
    const oppChosen = visibleRoster.find((c) => c.id === this.selectedOppId && c.id !== chosen.id) || visibleRoster.find((c) => c.id !== chosen.id) || visibleRoster[1];
    if (this.selectedOppId !== oppChosen.id) this.selectedOppId = oppChosen.id;
    const others = visibleRoster.filter((c) => c.id !== chosen.id && c.id !== oppChosen.id);
    const humanEquipment = sanitizeEquipment(this.equipment);

    const makeActor = (profile, team, role, laneSign) => {
      const isHuman = role === 'player';
      const equipment = isHuman ? humanEquipment : getDefaultAIEquipment(profile);
      const paddleSkin = getPaddleSkinDef(equipment.paddleSkin, PADDLE_SHOP);
      const paddleMods = getPaddleModifiers(equipment);

      // 3D procedural hero renderer in-match & on 3D pedestal (2D WebP portraits used in Character Select & Avatar)
      const visual = createChibiCharacter(profile, role, paddleSkin, isHuman ? this.customAppearance : null);
      this.sceneManager.scene.add(visual.root);
      return {
        id: `${team}_${role}`,
        profile,
        team,
        role,
        isHuman,
        laneSign,
        equipment,
        paddleMods,
        aiSwingCooldown: 0,
        visual,
        pos: new THREE.Vector3(0, 0, team === 'you' ? 5.2 : -5.2),
        facingY: team === 'you' ? Math.PI : 0,
        aiTarget: new THREE.Vector3(0, 0, team === 'you' ? 4.5 : -4.5),
      };
    };

    if (this.mode === 'doubles') {
      this.players.push(makeActor(chosen, 'you', 'player', 1));
      this.players.push(makeActor(others[0], 'you', 'partner', -1));
      this.players.push(makeActor(oppChosen, 'opp', 'opp1', -1));
      this.players.push(makeActor(others[1], 'opp', 'opp2', 1));
    } else {
      this.players.push(makeActor(chosen, 'you', 'player', 0));
      this.players.push(makeActor(oppChosen, 'opp', 'opp1', 0));
    }

    const humanActor = this.getHuman();
    if (humanActor && this.auraManager) {
      this.auraManager.setEquippedAura(humanActor, this.equippedAuraId);
    }

    this._positionForServe();
    if (isMenuPreview) {
      this.sceneManager.setPedestalVisible(true);
      this.players.forEach((p) => {
        if (p.isHuman) {
          p.pos.set(0, 0.24, 4.6);
          p.facingY = 0;
          p.visual.root.position.copy(p.pos);
          p.visual.root.rotation.y = p.facingY;
          p.visual.root.visible = true;
          p.visual.footRing.visible = false;
        } else {
          p.visual.root.visible = false;
        }
      });
      this.ball.setVisible(false);
    } else {
      this.sceneManager.setPedestalVisible(false);
      this.players.forEach((p) => {
        p.visual.root.visible = true;
        p.visual.footRing.visible = true;
      });
    }
  }

  setPreviewAura(auraId) {
    const human = this.getHuman();
    if (human && this.auraManager) this.auraManager.setPreviewAura(human, auraId);
  }

  clearPreviewAura() {
    if (this.auraManager) this.auraManager.clearAllPreviews();
  }

  startMatch() {
    this.sound.init();
    this.clearPreviewAura();
    this.sound.setAmbienceState(true, this.sceneManager.getTimeOfDay(), false);
    this.currentMatchId = `match_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    this.matchPowerShots = 0;
    this.matchNetCordWins = 0;
    this.netCordInPoint = false;
    this.ggDelayTimer = 0;
    this.pendingGameOver = null;
    this.score.reset(this.mode, this.ruleMode);
    this.playerCtrl.resetForMatch();
    this.vfx.reset();
    this.effects.reset();
    this.setupRoster(false);
    this.ball.setVisible(true);

    this.state = GAME_STATE.SERVE_WAIT;
    this._positionForServe();
    this._updateHUD();
    this.hud.showCallout('GAME NA!', 'gold');
    this.sound.playWhistle();
  }

  _positionForServe() {
    const serveX = this.score.getServeX();
    const human = this.getHuman();
    const partner = this.players.find((p) => p.role === 'partner');
    const opp1 = this.players.find((p) => p.role === 'opp1');
    const opp2 = this.players.find((p) => p.role === 'opp2');

    if (this.mode === 'singles') {
      if (this.score.servingTeam === 'you') {
        human.pos.set(serveX, 0, COURT.HALF_LENGTH + 0.35);
        opp1.pos.set(-serveX, 0, -(COURT.HALF_LENGTH + 0.15));
      } else {
        opp1.pos.set(serveX, 0, -(COURT.HALF_LENGTH + 0.35));
        human.pos.set(-serveX, 0, COURT.HALF_LENGTH + 0.15);
      }
    } else if (this.score.servingTeam === 'you') {
      human.pos.set(serveX, 0, COURT.HALF_LENGTH + 0.35);
      human.laneSign = Math.sign(serveX);
      partner.pos.set(-serveX, 0, COURT.HALF_LENGTH - 0.5);
      partner.laneSign = -Math.sign(serveX);
      opp1.pos.set(-serveX, 0, -(COURT.HALF_LENGTH + 0.1));
      opp1.laneSign = -Math.sign(serveX);
      opp2.pos.set(serveX, 0, -(COURT.KITCHEN + 0.55));
      opp2.laneSign = Math.sign(serveX);
    } else {
      opp1.pos.set(serveX, 0, -(COURT.HALF_LENGTH + 0.35));
      opp1.laneSign = Math.sign(serveX);
      opp2.pos.set(-serveX, 0, -(COURT.HALF_LENGTH - 0.5));
      opp2.laneSign = -Math.sign(serveX);
      human.pos.set(-serveX, 0, COURT.HALF_LENGTH + 0.1);
      human.laneSign = -Math.sign(serveX);
      partner.pos.set(serveX, 0, COURT.KITCHEN + 0.55);
      partner.laneSign = Math.sign(serveX);
    }

    this.players.forEach((p) => {
      p.facingY = p.team === 'you' ? Math.PI : 0;
      p.visual.root.position.copy(p.pos);
      p.visual.root.rotation.y = p.facingY;
      if (p.visual.resetAnimation) p.visual.resetAnimation();
    });

    const server = this.score.servingTeam === 'you' ? human : opp1;
    this.ball.placeInHand(
      server.pos.x + (server.team === 'you' ? 0.24 : -0.24),
      0.74,
      server.pos.z + (server.team === 'you' ? -0.16 : 0.16)
    );

    this.score.rallyCount = 0;
    this.score.handsCount = 0;
    this.netCordInPoint = false;
    this.aiServeTimer = 0.85;
    this.playerCtrl.resetForPoint();
    this.hud.setTimingVisible(false);
    this.hud.setServeHint(this.score.servingTeam === 'you');
  }

  _performServe(server) {
    // Prevent duplicate serve initialization
    if (this.state !== GAME_STATE.SERVE_WAIT || this.ball.active || !server) return;

    const isYou = server.team === 'you';
    const serveBoxSign = isYou ? -this.score.serveSide : this.score.serveSide; // Diagonal opponent service box
    let targetX = serveBoxSign * (1.35 + (Math.random() - 0.5) * 0.7);
    let targetZ = isYou ? -(COURT.HALF_LENGTH - 1.35) : (COURT.HALF_LENGTH - 1.35);

    // Allow human server to steer serve placement within the legal diagonal service box
    if (isYou) {
      const aim = this.playerCtrl.getAimTarget(this.sceneManager.camera, this.courtFlipped, 'normal', 0.35, server.pos.x);
      const boxMinX = serveBoxSign > 0 ? 0.35 : -(COURT.HALF_WIDTH - 0.35);
      const boxMaxX = serveBoxSign > 0 ? (COURT.HALF_WIDTH - 0.35) : -0.35;
      targetX = THREE.MathUtils.clamp(aim.tx, boxMinX, boxMaxX);
      targetZ = THREE.MathUtils.clamp(aim.tz, -(COURT.HALF_LENGTH - 0.45), -(COURT.KITCHEN + 0.55));
    }

    this.ball.pos.set(server.pos.x, 1.05, server.pos.z + (isYou ? -0.35 : 0.35));
    this.ball.prevPos.copy(this.ball.pos);
    this.ball.active = true;
    this.ball.lastHitterTeam = server.team;
    this.ball.lastHitterId = server.id;
    this.ball.bouncesOnSide = 0;
    this.ball.isServeShot = true;

    const kmh = this.ball.launchTo(targetX, targetZ, 0.96, 0xffd23f, 0.08, 0, -0.8);
    this.hud.showSpeed(kmh);
    this.vfx.emitPaddleImpact(this.ball.pos, 'normal', false);
    this.effects.emitHitImpact(this.ball.pos, 'normal');
    server.visual.triggerSwing('serve');
    this.sound.playPaddleShot('serve', false);

    this.score.rallyCount = 1;
    this.state = GAME_STATE.PLAYING;
    this.hud.setServeHint(false);
    this._updateHUD();
  }

  _tryHumanHit(shotType, chargeRatio) {
    const human = this.getHuman();
    if (!human) return false;
    if (this.state === GAME_STATE.SERVE_WAIT && this.score.servingTeam === 'you') {
      this._performServe(human);
      return true;
    }
    if (this.state !== GAME_STATE.PLAYING) return false;

    // Prevent duplicate hits during a single swing cooldown
    if (this.playerCtrl.swingCooldown > 0) return false;

    const b = this.ball;
    if (!b.active || b.lastHitterTeam === 'you') return false;

    const dist = Math.hypot(b.pos.x - human.pos.x, b.pos.z - human.pos.z);
    const maxReach = this.playerCtrl.getHitReach();
    if (dist > maxReach || b.pos.y > 2.55 || b.pos.z < -0.2) return false;

    if (PickleballRules.isTwoBounceFault(this.score.rallyCount, b.bouncesOnSide)) {
      this._awardPoint('opp', pickRandom(CALLOUTS.twoBounce), 'coral');
      return true;
    }
    if (PickleballRules.isKitchenFault(b.bouncesOnSide, human.pos.z)) {
      this._awardPoint('opp', pickRandom(CALLOUTS.kitchen), 'coral');
      return true;
    }

    // Lock swing immediately to guarantee at most one hit per swing (scaled by equipped paddle recovery)
    const paddleMods = human.paddleMods || getPaddleModifiers(human.equipment);
    this.playerCtrl.swingCooldown = THREE.MathUtils.clamp(0.24 * paddleMods.recoveryScale, 0.18, 0.32);

    let isPerfect = false;
    let isOvercharged = false;
    let finalType = shotType;
    if (shotType !== 'lob' && shotType !== 'ulti') {
      const tier = this.playerCtrl.classifyChargeShot(chargeRatio);
      if (tier === 'dink') {
        finalType = 'dink';
      } else if (tier === 'normal') {
        finalType = 'normal';
      } else {
        // Power tier: smash when ball is high near kitchen, otherwise power drive
        finalType = b.pos.y > 1.32 && human.pos.z < 3.7 ? 'smash' : 'power';
        isPerfect = chargeRatio >= 0.50 && chargeRatio <= 0.68;
        isOvercharged = chargeRatio > 0.76;
      }
    }

    const { tx, tz } = this.playerCtrl.getAimTarget(
      this.sceneManager.camera,
      this.courtFlipped,
      finalType === 'ulti' || finalType === 'smash' ? 'power' : finalType,
      chargeRatio,
      human.pos.x
    );
    // Determine forehand vs backhand based on ball side relative to player facing (-Z)
    const isBackhandSide = b.pos.x < human.pos.x - 0.12;
    let flightTime = 0.74;
    let trailColor = 0x38bdf8;
    let swingAnim = isBackhandSide ? 'backhand' : 'forehand';
    let spinX = 0;
    let spinY = 0;
    let kmh = 0;

    if (shotType === 'ulti') {
      const uType = human.profile.ultiType || 'power';
      this.playerCtrl.ultiMeter = 0;
      this.score.smashes++;
      this.score.perfectHits++;
      this.hitstopTimer = 0.065;
      this._triggerShake(0.24, 0.24);
      this.sound.playUltiSound();
      this.hud.showCallout(human.profile.ultiName || 'ULTI SMASH!', 'gold');

      if (uType === 'power') {
        flightTime = 0.44; trailColor = 0xff595e; spinY = -4.0; swingAnim = 'smash';
      } else if (uType === 'curve') {
        flightTime = 0.66; trailColor = 0xc084fc; spinX = (tx >= 0 ? -1 : 1) * 7.8; spinY = -2.2;
      } else {
        flightTime = 0.78; trailColor = 0x38bdf8; spinY = 2.6; swingAnim = 'dink';
      }
      kmh = b.launchTo(tx, uType === 'drop' ? -1.15 : tz, flightTime, trailColor, 0.08, spinX, spinY);
    } else {
      let controlJitter = 0;
      if (finalType === 'dink') {
        flightTime = 0.92; trailColor = 0x7dd3fc; swingAnim = 'dink'; spinY = 1.6;
        if (Math.random() < 0.45) this.hud.showCallout(pickRandom(CALLOUTS.dink), 'sky');
      } else if (finalType === 'lob') {
        flightTime = 1.48; trailColor = 0xa78bfa; swingAnim = 'lob'; spinY = 0.7;
        this.hud.showCallout(pickRandom(CALLOUTS.lob), 'sky');
      } else if (finalType === 'normal') {
        flightTime = 0.74; trailColor = 0x7ae582; spinY = -1.3;
        spinX = (tx - human.pos.x) * 0.3;
      } else if (finalType === 'smash') {
        flightTime = isPerfect ? 0.50 : 0.58; trailColor = 0xffd23f; swingAnim = 'smash'; spinY = -2.9;
        controlJitter = isOvercharged ? (Math.random() - 0.5) * 0.7 : 0;
        this.score.smashes++;
        if (isPerfect) this.score.perfectHits++;
        this.hitstopTimer = 0.04;
        this._triggerShake(0.16, 0.14);
        this.hud.showCallout(pickRandom(CALLOUTS.perfect), 'gold');
      } else {
        // Power drive: faster than Normal with slight control trade-off if overcharged
        flightTime = isPerfect ? 0.56 : isOvercharged ? 0.54 : 0.63;
        trailColor = isPerfect ? 0xffd23f : 0xff9f1c;
        spinY = -2.3;
        spinX = (tx - human.pos.x) * 0.48;
        controlJitter = isOvercharged ? (Math.random() - 0.5) * 0.85 : (Math.random() - 0.5) * 0.18;
        if (isPerfect) {
          this.score.perfectHits++;
          this.hitstopTimer = 0.03;
          this._triggerShake(0.09, 0.09);
          this.hud.showCallout('PERFECT!', 'gold');
        }
      }

      this.playerCtrl.ultiMeter = Math.min(100, this.playerCtrl.ultiMeter + (isPerfect ? 34 : 20));
      const fatigueJitter = this.playerCtrl.stamina < 0.25 ? (Math.random() - 0.5) * 0.65 : 0;
      const scaledJitter = controlJitter * paddleMods.aimJitterScale;
      const applyPowerMod = finalType === 'normal' || finalType === 'power' || finalType === 'smash';
      const powerMult = human.profile.powerBonus * (applyPowerMod ? paddleMods.powerScale : 1.0);
      const targetX = THREE.MathUtils.clamp(tx + scaledJitter + fatigueJitter, -COURT.HALF_WIDTH - 0.9, COURT.HALF_WIDTH + 0.9);
      const equippedAura = this.equippedAuraId ? getAuraDef(this.equippedAuraId) : null;
      const finalTrailColor = (equippedAura && (isPerfect || finalType === 'power' || finalType === 'smash'))
        ? equippedAura.primary
        : trailColor;
      kmh = b.launchTo(targetX, tz, flightTime / powerMult, finalTrailColor, 0.08, spinX, spinY);
    }

    if (shotType === 'ulti' || finalType === 'power' || finalType === 'smash') {
      this.matchPowerShots += 1;
    }

    this.hud.showSpeed(kmh);
    this.vfx.emitPaddleImpact(b.pos, shotType === 'ulti' ? 'ulti' : finalType, isPerfect);
    this.effects.emitHitImpact(b.pos, shotType === 'ulti' ? 'ulti' : finalType);
    if (this.auraManager) {
      const auraAction = shotType === 'ulti' ? 'ulti' : isPerfect ? 'perfect' : finalType;
      this.auraManager.activateAura(human, auraAction);
    }
    if (finalType === 'smash' || shotType === 'ulti') {
      this.vfx.emitFootDust(human.pos.x, human.pos.z, 0xffd23f);
      this.effects.emitDustPuff(human.pos.x, human.pos.z);
    }
    if (b.bouncesOnSide === 0 && human.pos.z < 3.4) {
      this.score.handsCount++;
      if (this.score.handsCount === 3) this.hud.showCallout(pickRandom(CALLOUTS.hands), 'gold');
    } else {
      this.score.handsCount = 0;
    }

    b.lastHitterTeam = 'you';
    b.lastHitterId = human.id;
    b.bouncesOnSide = 0;
    b.isServeShot = false;
    this.score.rallyCount++;
    this.score.maxRally = Math.max(this.score.maxRally, this.score.rallyCount);

    human.visual.triggerSwing(swingAnim);
    if (shotType === 'ulti' && human.visual.animator?.setTransientExpression) {
      human.visual.animator.setTransientExpression('shout', 0.6);
    }
    this.sound.playPaddleShot(shotType === 'ulti' ? 'ulti' : finalType, isPerfect);
    this._updateHUD();
    return true;
  }

  _performAIHit(actor) {
    const b = this.ball;
    const mods = actor.paddleMods || getPaddleModifiers(actor.equipment);
    actor.aiSwingCooldown = THREE.MathUtils.clamp(0.24 * mods.recoveryScale, 0.18, 0.32);
    const { shot, tx, tz, flightTime, trailColor, spinY } = this.ai.computeShot(actor, b, this.difficulty, this.players);
    const kmh = b.launchTo(tx, tz, flightTime, trailColor, 0.08, 0, spinY);
    this.hud.showSpeed(kmh);
    this.vfx.emitPaddleImpact(b.pos, shot, shot === 'smash');
    this.effects.emitHitImpact(b.pos, shot);

    if (b.bouncesOnSide === 0 && Math.abs(actor.pos.z) < 3.4) {
      this.score.handsCount++;
      if (this.score.handsCount === 3) this.hud.showCallout(pickRandom(CALLOUTS.hands), 'gold');
    } else {
      this.score.handsCount = 0;
    }

    b.lastHitterTeam = actor.team;
    b.lastHitterId = actor.id;
    b.bouncesOnSide = 0;
    b.isServeShot = false;
    this.score.rallyCount++;
    this.score.maxRally = Math.max(this.score.maxRally, this.score.rallyCount);

    const isAiBackhand = actor.team === 'you' ? b.pos.x < actor.pos.x - 0.12 : b.pos.x > actor.pos.x + 0.12;
    const aiSwing =
      shot === 'smash' ? 'smash' :
      shot === 'dink' ? 'dink' :
      shot === 'lob' ? 'lob' :
      isAiBackhand ? 'backhand' : 'forehand';
    actor.visual.triggerSwing(aiSwing);
    this.sound.playPaddleShot(shot, shot === 'smash');
    this._updateHUD();
  }

  _awardPoint(winnerTeam, reasonText, colorClass = 'lime') {
    if (this.state !== GAME_STATE.PLAYING) return;
    this.state = GAME_STATE.POINT_PAUSE;
    this.pointPauseTimer = 1.45;
    this.ball.active = false;
    this.playerCtrl.resetForPoint();
    this.hud.setTimingVisible(false);

    const res = this.score.awardRally(winnerTeam, reasonText);
    if (this.netCordInPoint && winnerTeam === 'you') {
      this.matchNetCordWins += 1;
    }
    this.netCordInPoint = false;
    const label = res.reason || (res.wonByYou ? pickRandom(CALLOUTS.pointYou) : pickRandom(CALLOUTS.pointOpp));
    this.hud.showCallout(label, colorClass);
    if (res.matchOver) {
      this.sound.playMatchResult(res.youWonMatch);
    } else {
      this.sound.playPoint(res.wonByYou);
      if (res.wonByYou || this.score.rallyCount >= 5) {
        this.sound.playCrowdCheer(this.score.rallyCount >= 6 ? 0.85 : 0.55);
      }
    }
    if (res.wonByYou) {
      this.sceneManager.triggerCrowdCheer(1.3);
      const hero = this.getHuman();
      if (hero && this.auraManager) this.auraManager.activateAura(hero, 'victory');
    }
    this.effects.triggerPointFlash(res.wonByYou);

    // Trigger brief win/lose character reactions, live FaceRig expressions & fiesta celebration burst!
    this.players.forEach((p) => {
      const wonPoint = p.team === winnerTeam;
      if (p.visual.triggerReaction) {
        p.visual.triggerReaction(res.matchOver ? 'win' : wonPoint ? 'win' : 'lose');
      }
      if (p.visual.animator?.setTransientExpression) {
        p.visual.animator.setTransientExpression(
          wonPoint ? 'happy' : { browAngle: -0.28, browHeight: -19, lidSquash: 0.1, mouth: 'sad', sweat: true },
          res.matchOver ? 4.0 : 1.15
        );
      }
      if (wonPoint && !res.matchOver) {
        this.vfx.emitCelebration(p.pos.x, p.pos.y, p.pos.z, false);
        this.effects.emitWinConfetti(p.pos.x, p.pos.y, p.pos.z, false);
      }
    });

    this._updateHUD();

    if (res.matchOver) {
      this.pointPauseTimer = 0;
      this.state = GAME_STATE.GAMEOVER;
      this.sceneManager.triggerCrowdCheer(3.0);
      this.hud.showCallout('GG!', 'gold');
      if (res.youWonMatch) {
        const hero = this.getHuman();
        if (hero) {
          this.vfx.emitCelebration(hero.pos.x, hero.pos.y, hero.pos.z, true);
          this.effects.emitWinConfetti(hero.pos.x, hero.pos.y, hero.pos.z, true);
        }
      }
      const rewardSummary = this.onMatchComplete
        ? this.onMatchComplete({
            matchId: this.currentMatchId,
            won: res.youWonMatch,
            maxRally: this.score.maxRally,
            perfectHits: this.score.perfectHits,
            smashes: this.score.smashes,
            powerShots: this.matchPowerShots,
            netCordWins: this.matchNetCordWins,
          })
        : null;
      this.pendingGameOver = {
        won: res.youWonMatch,
        youScore: this.score.scores.you,
        oppScore: this.score.scores.opp,
        maxRally: this.score.maxRally,
        perfectHits: this.score.perfectHits,
        smashes: this.score.smashes,
        rewardSummary,
      };
      this.ggDelayTimer = 1.05;
    }
  }

  _triggerShake(amp, dur) {
    this.shakeAmp = amp;
    this.shakeTimer = dur;
  }

  _updateBall(dt) {
    const b = this.ball;
    if (!b.active) {
      b.syncVisuals(dt);
      return;
    }

    b.prevPos.copy(b.pos);
    BallPhysics.step(b, dt);

    // Exact z=0 net-plane interpolation + authentic net-cord tape dribble!
    const netCheck = BallPhysics.evaluateNetCrossing(b.prevPos, b.pos);
    if (netCheck.status === 'fault') {
      this.sound.playNetHit(false);
      this.vfx.emitNetContact(netCheck.crossX, netCheck.crossY, false);
      b.vel.z *= -0.25;
      b.vel.y = Math.min(b.vel.y, 0.5);
      const winner = b.lastHitterTeam === 'you' ? 'opp' : 'you';
      this._awardPoint(winner, pickRandom(CALLOUTS.net), winner === 'you' ? 'lime' : 'coral');
      return;
    } else if (netCheck.status === 'cord') {
      // Ball grazes the top white tape: pops up gently and slows down (dribble over!)
      this.netCordInPoint = true;
      this.sound.playNetHit(true);
      this.vfx.emitNetContact(netCheck.crossX, netCheck.netHeight + 0.04, true);
      b.pos.y = Math.max(b.pos.y, netCheck.netHeight + 0.08);
      b.vel.z *= 0.58;
      b.vel.x *= 0.72;
      b.vel.y = Math.max(1.9, Math.abs(b.vel.y) * 0.45 + 1.6);
      b.spinX *= 0.3;
      b.spinY = 0.6;
      this.hud.showCallout('NET CORD!', 'sky');
    }

    if (b.pos.y <= COURT.BALL_RADIUS) {
      const bounceIntensity = BallPhysics.applyFloorBounce(b);
      this.sound.playBounce(bounceIntensity);
      b.triggerBounceSquash();

      b.bouncesOnSide++;
      if (b.bouncesOnSide === 1) {
        const isOut = PickleballRules.isFirstBounceOut(b);
        this.vfx.emitCourtBounce(b.pos.x, b.pos.z, bounceIntensity, isOut);
        if (isOut) {
          this.sound.playOutCall();
          const winner = b.lastHitterTeam === 'you' ? 'opp' : 'you';
          this._awardPoint(winner, pickRandom(CALLOUTS.out), winner === 'you' ? 'lime' : 'coral');
          return;
        }
      } else if (b.bouncesOnSide >= 2) {
        this.vfx.emitCourtBounce(b.pos.x, b.pos.z, bounceIntensity, false);
        const winner = b.lastHitterTeam || 'you';
        this._awardPoint(
          winner,
          winner === 'you' ? pickRandom(CALLOUTS.pointYou) : pickRandom(CALLOUTS.pointOpp),
          winner === 'you' ? 'lime' : 'coral'
        );
        return;
      }
    }

    b.syncVisuals(dt);
  }

  _updateCamera(dt) {
    const cam = this.sceneManager.camera;
    const human = this.getHuman();
    const flip = this.courtFlipped ? -1 : 1;

    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3(0, 0.8, 0);

    if (this.state === GAME_STATE.MENU) {
      this.sceneManager.setRoofVisible(true);
      const isPortrait = window.innerHeight >= window.innerWidth;
      const isNarrow = window.innerWidth <= 820;
      const sway = Math.sin(this.elapsed * 0.45) * (this.selectionCameraMode ? 0.14 : 0.3);
      if (this.selectionCameraMode) {
        if (isPortrait) {
          // Frame 3D pedestal in TOP ~35% of portrait viewport
          desiredPos.set(sway, 2.05, 8.9);
          desiredLook.set(0, -0.35, 4.5);
        } else {
          // Frame 3D pedestal in LEFT ~35% of desktop/landscape viewport
          desiredPos.set(1.55 + sway, 1.95, 8.55);
          desiredLook.set(1.55, 0.92, 4.5);
        }
      } else {
        desiredPos.set(sway, isNarrow ? 2.25 : 2.05, isNarrow ? 10.6 : 9.1);
        desiredLook.set(0, isNarrow ? 0.65 : 1.0, 4.5);
      }
    } else {
      const mode = CAMERA_MODES[this.camModeIdx];
      this.sceneManager.setRoofVisible(mode !== 'HIGH');
      if (mode === 'COURT') {
        desiredPos.set(human ? human.pos.x * 0.18 : 0, 7.4, 16.2 * flip);
        desiredLook.set(0, 0.5, 1.45 * flip);
      } else if (mode === 'FOLLOW' && human) {
        desiredPos.set(human.pos.x * 0.72, 4.25, human.pos.z + 6.8 * flip);
        desiredLook.set(human.pos.x * 0.3, 0.85, -0.8 * flip);
      } else {
        desiredPos.set(0, 14.8, 9.4 * flip);
        desiredLook.set(0, 0, 0);
      }
    }

    cam.position.lerp(desiredPos, Math.min(1, dt * 6));
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      cam.position.x += (Math.random() - 0.5) * this.shakeAmp;
      cam.position.y += (Math.random() - 0.5) * this.shakeAmp;
    }
    cam.lookAt(desiredLook);
  }

  _updateHUD() {
    this.sceneManager.updateRallyBoard(this.score.rallyCount);
    this.hud.updateScoreboard({
      mode: this.mode,
      ruleMode: this.ruleMode,
      scores: this.score.scores,
      servingTeam: this.score.servingTeam,
      serverNumber: this.score.serverNumber,
      serveSide: this.score.serveSide,
      rallyCount: this.score.rallyCount,
      ultiMeter: this.playerCtrl.ultiMeter,
      playerName: this.customPlayerName || this.getHuman()?.profile.name || 'IKAW',
    });
  }

  // PUBLIC INPUT ACTIONS
  beginCharge() {
    this.sound.init();
    if (this.state === GAME_STATE.SERVE_WAIT && this.score.servingTeam === 'you') {
      this._performServe(this.getHuman());
      return;
    }
    if (this.state !== GAME_STATE.PLAYING) return;
    this.playerCtrl.charging = true;
    this.playerCtrl.chargeTime = 0;
  }

  releaseCharge() {
    if (!this.playerCtrl.charging) return;
    const ratio = this.playerCtrl.chargeTime;
    this.playerCtrl.charging = false;
    this.playerCtrl.chargeTime = 0;

    const shotType = this.playerCtrl.classifyChargeShot(ratio);
    if (!this._tryHumanHit(shotType, ratio)) {
      this.playerCtrl.swingBuffer = 0.18;
      this.playerCtrl.bufferedShot = { type: shotType, charge: ratio };
    }
  }

  triggerLob() {
    this.sound.init();
    if (this.state !== GAME_STATE.PLAYING) return;
    if (!this._tryHumanHit('lob', 0.5)) {
      this.playerCtrl.swingBuffer = 0.22;
      this.playerCtrl.bufferedShot = { type: 'lob', charge: 0.5 };
    }
  }

  triggerUlti() {
    this.sound.init();
    if (this.state !== GAME_STATE.PLAYING || this.playerCtrl.ultiMeter < 100) return;
    if (!this._tryHumanHit('ulti', 0.55)) {
      this.playerCtrl.swingBuffer = 0.28;
      this.playerCtrl.bufferedShot = { type: 'ulti', charge: 0.55 };
    }
  }

  triggerDash() {
    if (this.state !== GAME_STATE.PLAYING) return;
    if (this.playerCtrl.tryDash(this.courtFlipped, this.sound)) {
      const human = this.getHuman();
      if (human) {
        this.vfx.emitFootDust(human.pos.x, human.pos.z);
        this.effects.emitDustPuff(human.pos.x, human.pos.z);
        if (this.auraManager) this.auraManager.activateAura(human, 'dash');
      }
    }
  }

  cycleCamera() {
    this.camModeIdx = (this.camModeIdx + 1) % CAMERA_MODES.length;
    return CAMERA_MODES[this.camModeIdx];
  }

  flipCourt() {
    this.courtFlipped = !this.courtFlipped;
    this.sceneManager.setNearHoopVisible(this.courtFlipped);
  }

  togglePause() {
    if (this.state === GAME_STATE.PLAYING || this.state === GAME_STATE.SERVE_WAIT) {
      this.prevStateBeforePause = this.state;
      this.state = GAME_STATE.PAUSED;
      this.sound.setAmbienceState(true, this.sceneManager.getTimeOfDay(), true);
      this.hud.setPaused(true);
    } else if (this.state === GAME_STATE.PAUSED) {
      this.state = this.prevStateBeforePause;
      this.sound.setAmbienceState(true, this.sceneManager.getTimeOfDay(), false);
      this.hud.setPaused(false);
    }
  }

  returnToMenu() {
    this.state = GAME_STATE.MENU;
    this.ggDelayTimer = 0;
    this.pendingGameOver = null;
    this.sound.setAmbienceState(false, this.sceneManager.getTimeOfDay(), false);
    this.playerCtrl.resetForPoint();
    this.vfx.reset();
    this.effects.reset();
    this.setupRoster(true);
  }

  // FRAME TICK
  update(clampedDt) {
    this.elapsed += clampedDt;
    this.sceneManager.updateEnvironment(clampedDt, this.elapsed);
    this.vfx.update(clampedDt);
    this.effects.update(clampedDt);
    if (this.auraManager) this.auraManager.update(clampedDt, this.elapsed);
    if (this.ggDelayTimer > 0) {
      this.ggDelayTimer -= clampedDt;
      if (this.ggDelayTimer <= 0 && this.pendingGameOver) {
        const data = this.pendingGameOver;
        this.pendingGameOver = null;
        this.hud.showGameOver(data);
      }
    }
    if (this.ball.active) {
      this.trailSpawnTimer -= clampedDt;
      if (this.trailSpawnTimer <= 0) {
        this.effects.emitBallTrail(this.ball.pos, this.ball.vel);
        this.trailSpawnTimer = 0.06;
      }
    }

    if (this.state === GAME_STATE.PAUSED) {
      this.sceneManager.render();
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= clampedDt;
      this.sceneManager.render();
      return;
    }

    const timeScale = this.playerCtrl.charging && this.state === GAME_STATE.PLAYING ? 0.55 : 1.0;
    const dt = clampedDt * timeScale;

    if (this.state === GAME_STATE.MENU || this.state === GAME_STATE.GAMEOVER) {
      this.players.forEach((p) => p.visual.updateAnimation(clampedDt, 0, this.elapsed));
    } else if (this.state === GAME_STATE.POINT_PAUSE) {
      this.pointPauseTimer -= clampedDt;
      this.players.forEach((p) => p.visual.updateAnimation(clampedDt, 0, this.elapsed));
      if (this.pointPauseTimer <= 0) {
        this.state = GAME_STATE.SERVE_WAIT;
        this._positionForServe();
        this._updateHUD();
      }
    } else if (this.state === GAME_STATE.SERVE_WAIT) {
      const human = this.getHuman();
      if (human) {
        this.playerCtrl.update(dt, human, {
          state: this.state,
          servingTeam: this.score.servingTeam,
          serveSide: this.score.serveSide,
          courtFlipped: this.courtFlipped,
          camera: this.sceneManager.camera,
          elapsed: this.elapsed,
          hud: this.hud,
          sound: this.sound,
          onBufferedHit: (type, charge) => this._tryHumanHit(type, charge),
        });
        // Keep ball cleanly tucked in server's hand while moving behind the baseline
        if (this.score.servingTeam === 'you' && !this.ball.active) {
          this.ball.pos.set(human.pos.x + 0.24, 0.74, human.pos.z - 0.16);
          this.ball.syncVisuals(0);
        }
      }
      this.players.forEach((p) => { if (!p.isHuman) p.visual.updateAnimation(dt, 0, this.elapsed); });
      this._updateBall(dt);

      if (this.score.servingTeam === 'opp') {
        this.aiServeTimer -= clampedDt;
        if (this.aiServeTimer <= 0) {
          const oppServer = this.players.find((p) => p.role === 'opp1');
          if (oppServer) this._performServe(oppServer);
        }
      }
    } else if (this.state === GAME_STATE.PLAYING) {
      const human = this.getHuman();
      if (human) {
        if (human.visual.animator?.setLowStamina) {
          human.visual.animator.setLowStamina(this.playerCtrl.stamina < 0.28);
        }
        this.playerCtrl.update(dt, human, {
          state: this.state,
          servingTeam: this.score.servingTeam,
          serveSide: this.score.serveSide,
          courtFlipped: this.courtFlipped,
          camera: this.sceneManager.camera,
          elapsed: this.elapsed,
          hud: this.hud,
          sound: this.sound,
          onBufferedHit: (type, charge) => this._tryHumanHit(type, charge),
        });
      }
      this.ai.update(dt, {
        players: this.players,
        ball: this.ball,
        mode: this.mode,
        difficulty: this.difficulty,
        rallyCount: this.score.rallyCount,
        state: this.state,
        elapsed: this.elapsed,
        onAIHit: (actor) => this._performAIHit(actor),
      });
      // Subtle ball-tracking head orientation for all active players
      if (this.ball.active) {
        this.players.forEach((p) => {
          if (!p.visual.setBallLook) return;
          const dx = this.ball.pos.x - p.pos.x;
          const dz = this.ball.pos.z - p.pos.z;
          const worldAngle = Math.atan2(dx, dz);
          let relYaw = worldAngle - p.facingY;
          while (relYaw > Math.PI) relYaw -= Math.PI * 2;
          while (relYaw < -Math.PI) relYaw += Math.PI * 2;
          p.visual.setBallLook(relYaw * 0.55);
        });
      }
      this._updateBall(dt);
    }

    this._updateCamera(clampedDt);
    this.sceneManager.render();
  }
}
