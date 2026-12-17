import * as THREE from 'three';
import { COURT, DIFFICULTY, CHIBI_ROSTER, PADDLE_SHOP, CALLOUTS, pickRandom } from './constants.js';
import { createChibiCharacter } from './chibi.js';

const CAMERA_MODES = ['COURT', 'FOLLOW', 'HIGH'];

export class PickleballGame {
  constructor(env, sound, ui) {
    this.env = env;
    this.sound = sound;
    this.ui = ui;

    // Match configuration
    this.mode = 'doubles';        // 'doubles' | 'singles'
    this.difficulty = 'medium';   // 'easy' | 'medium' | 'hard'
    this.ruleMode = 'rally7';     // 'rally7' | 'rally11' | 'sideout11'
    this.selectedCharId = 'jobert';
    this.selectedPaddleId = 'default';
    this.customPlayerName = '';
    this.ultiMeter = 0; // 0 to 100

    // State machine: 'menu' | 'serve_wait' | 'playing' | 'point_pause' | 'paused' | 'gameover'
    this.state = 'menu';
    this.prevStateBeforePause = 'playing';

    // Score & pickleball rules
    this.scores = { you: 0, opp: 0 };
    this.servingTeam = 'you';     // 'you' | 'opp'
    this.serverNumber = 2;        // Doubles starts at 0-0-2 in side-out
    this.serveSide = 1;           // +1 = right box (from server POV), -1 = left box
    this.rallyCount = 0;
    this.handsCount = 0;
    this.maxRally = 0;
    this.perfectHits = 0;
    this.smashes = 0;

    // Camera
    this.camModeIdx = 0;
    this.courtFlipped = false;
    this.shakeTimer = 0;
    this.shakeAmp = 0;
    this.hitstopTimer = 0;

    // Input state
    this.keys = {};
    this.mouseNdc = new THREE.Vector2(0, 0);
    this.mouseActive = false;
    this.touchMove = { x: 0, z: 0 };
    this.charging = false;
    this.chargeTime = 0;
    this.swingBuffer = 0;
    this.bufferedShot = null;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.dashDir = new THREE.Vector2(0, 0);
    this.stamina = 1.0;

    // Timers
    this.elapsed = 0;
    this.pointPauseTimer = 0;
    this.aiServeTimer = 0;

    // Entities
    this.players = [];
    this.ball = this._createBall();
    this.aimRing = this._createAimRing();
    this.bounceRipples = [];

    this.raycaster = new THREE.Raycaster();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    // Spawn initial menu showcase characters
    this.setupRoster(true);
  }

  _createBall() {
    const group = new THREE.Group();

    // Bright neon-yellow pickleball
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(COURT.BALL_RADIUS, 16, 14),
      new THREE.MeshToonMaterial({ color: 0xeaff00 })
    );
    mesh.castShadow = true;
    group.add(mesh);

    // Ground shadow disc
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(COURT.BALL_RADIUS * 1.35, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    this.env.scene.add(shadow);

    // Ball trail dots (12 fading spheres for sleek stylized arc!)
    const trail = [];
    for (let i = 0; i < 12; i++) {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(COURT.BALL_RADIUS * (0.78 - i * 0.05), 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: (1 - i / 12) * 0.55,
          depthWrite: false,
        })
      );
      dot.visible = false;
      this.env.scene.add(dot);
      trail.push(dot);
    }

    this.env.scene.add(group);

    return {
      group,
      mesh,
      shadow,
      trail,
      trailHistory: [],
      pos: new THREE.Vector3(0, 1.2, 5.5),
      vel: new THREE.Vector3(0, 0, 0),
      spinX: 0,
      spinY: 0,
      lastHitterTeam: null,
      lastHitterId: null,
      bouncesOnSide: 0,
      isServeShot: false,
      serveTargetSideX: 1,
      active: false,
      trailColor: 0x38bdf8,
    };
  }

  _createAimRing() {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.45, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffd23f,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    g.add(ring);

    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })
    );
    dot.rotation.x = -Math.PI / 2;
    dot.position.y = 0.04;
    g.add(dot);

    g.visible = false;
    this.env.scene.add(g);
    return g;
  }

  _spawnBounceRipple(x, z, color = 0xffffff) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.1, 0.18, 20),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.03, z);
    this.env.scene.add(mesh);
    this.bounceRipples.push({ mesh, age: 0, maxAge: 0.42 });
  }

  setupRoster(isMenuPreview = false) {
    // Clear existing players from scene
    this.players.forEach((p) => this.env.scene.remove(p.visual.root));
    this.players = [];

    const chosen = CHIBI_ROSTER.find((c) => c.id === this.selectedCharId) || CHIBI_ROSTER[0];
    const others = CHIBI_ROSTER.filter((c) => c.id !== chosen.id);

    const paddleSkin = PADDLE_SHOP.find((p) => p.id === this.selectedPaddleId) || PADDLE_SHOP[0];
    const makeActor = (profile, team, role, laneSign) => {
      const visual = createChibiCharacter(profile, role, role === 'player' ? paddleSkin : null);
      this.env.scene.add(visual.root);
      return {
        id: `${team}_${role}`,
        profile,
        team,         // 'you' (+Z side) | 'opp' (-Z side)
        role,         // 'player' | 'partner' | 'opp1' | 'opp2'
        isHuman: role === 'player',
        laneSign,     // -1 (left) | +1 (right) | 0 (singles center)
        visual,
        pos: new THREE.Vector3(0, 0, team === 'you' ? 5.2 : -5.2),
        vel: new THREE.Vector3(0, 0, 0),
        facingY: team === 'you' ? Math.PI : 0,
        aiReactionTimer: 0,
        aiTarget: new THREE.Vector3(0, 0, team === 'you' ? 4.5 : -4.5),
      };
    };

    if (this.mode === 'doubles') {
      this.players.push(makeActor(chosen, 'you', 'player', 1));
      this.players.push(makeActor(others[0], 'you', 'partner', -1));
      this.players.push(makeActor(others[1], 'opp', 'opp1', -1));
      this.players.push(makeActor(others[2], 'opp', 'opp2', 1));
    } else {
      this.players.push(makeActor(chosen, 'you', 'player', 0));
      this.players.push(makeActor(others[0], 'opp', 'opp1', 0));
    }

    this._positionForServe();
    if (isMenuPreview) {
      // Position human hero proudly on the centered 3D Lobby Pedestal!
      this.env.setPedestalVisible(true);
      this.players.forEach((p) => {
        if (p.isHuman) {
          p.pos.set(0, 0.24, 4.6);
          p.facingY = 0; // Face straight toward the camera!
          p.visual.root.position.copy(p.pos);
          p.visual.root.rotation.y = p.facingY;
          p.visual.root.visible = true;
          p.visual.footRing.visible = false;
        } else {
          // Keep lobby stage clean so hero shines solo on the glowing pedestal!
          p.visual.root.visible = false;
        }
      });
      this.ball.group.visible = false;
      this.ball.shadow.visible = false;
    } else {
      this.env.setPedestalVisible(false);
      this.players.forEach((p) => {
        p.visual.root.visible = true;
        p.visual.footRing.visible = true;
      });
    }
  }

  getHuman() {
    return this.players.find((p) => p.isHuman);
  }

  startMatch() {
    this.sound.init();
    this.scores = { you: 0, opp: 0 };
    this.servingTeam = 'you';
    this.serverNumber = this.mode === 'doubles' ? 2 : 1;
    this.serveSide = 1; // Even score = right side
    this.rallyCount = 0;
    this.handsCount = 0;
    this.maxRally = 0;
    this.perfectHits = 0;
    this.smashes = 0;
    this.stamina = 1.0;
    this.ultiMeter = 25; // Start with 25% charge so players get to use ULTI quickly!
    this.charging = false;
    this.chargeTime = 0;

    this.setupRoster(false);
    this.ball.group.visible = true;
    this.ball.shadow.visible = true;

    this.state = 'serve_wait';
    this._positionForServe();
    this._updateHUD();
    this.ui.showCallout('GAME NA!', 'gold');
    this.sound.playWhistle();
  }

  _positionForServe() {
    const scoreOfServer = this.servingTeam === 'you' ? this.scores.you : this.scores.opp;
    // Even score serves from server's RIGHT side; odd from LEFT side
    // For 'you' facing -Z: right side is +X. For 'opp' facing +Z: right side is -X.
    const isEven = scoreOfServer % 2 === 0;
    const youRightX = 1.45;
    const serveX = this.servingTeam === 'you'
      ? (isEven ? youRightX : -youRightX)
      : (isEven ? -youRightX : youRightX);
    this.serveSide = isEven ? 1 : -1;

    const human = this.getHuman();
    const partner = this.players.find((p) => p.role === 'partner');
    const opp1 = this.players.find((p) => p.role === 'opp1');
    const opp2 = this.players.find((p) => p.role === 'opp2');

    if (this.mode === 'singles') {
      if (this.servingTeam === 'you') {
        human.pos.set(serveX, 0, COURT.HALF_LENGTH + 0.35);
        opp1.pos.set(-serveX, 0, -(COURT.HALF_LENGTH + 0.15));
      } else {
        opp1.pos.set(serveX, 0, -(COURT.HALF_LENGTH + 0.35));
        human.pos.set(-serveX, 0, COURT.HALF_LENGTH + 0.15);
      }
    } else {
      if (this.servingTeam === 'you') {
        // Human serves from serveX; partner stands on opposite half
        human.pos.set(serveX, 0, COURT.HALF_LENGTH + 0.35);
        human.laneSign = Math.sign(serveX);
        partner.pos.set(-serveX, 0, COURT.HALF_LENGTH - 0.5);
        partner.laneSign = -Math.sign(serveX);
        // Receivers: diagonal receiver stands back, other near kitchen
        opp1.pos.set(-serveX, 0, -(COURT.HALF_LENGTH + 0.1));
        opp1.laneSign = -Math.sign(serveX);
        opp2.pos.set(serveX, 0, -(COURT.KITCHEN + 0.55));
        opp2.laneSign = Math.sign(serveX);
      } else {
        opp1.pos.set(serveX, 0, -(COURT.HALF_LENGTH + 0.35));
        opp1.laneSign = Math.sign(serveX);
        opp2.pos.set(-serveX, 0, -(COURT.HALF_LENGTH - 0.5));
        opp2.laneSign = -Math.sign(serveX);
        // Human receives diagonally
        human.pos.set(-serveX, 0, COURT.HALF_LENGTH + 0.1);
        human.laneSign = -Math.sign(serveX);
        partner.pos.set(serveX, 0, COURT.KITCHEN + 0.55);
        partner.laneSign = Math.sign(serveX);
      }
    }

    this.players.forEach((p) => {
      p.vel.set(0, 0, 0);
      p.facingY = p.team === 'you' ? Math.PI : 0;
      p.visual.root.position.copy(p.pos);
      p.visual.root.rotation.y = p.facingY;
      p.visual.setCharge(0);
    });

    // Place ball in server's hand
    const server = this.servingTeam === 'you' ? human : opp1;
    this.ball.pos.set(server.pos.x + (server.team === 'you' ? 0.32 : -0.32), 1.0, server.pos.z + (server.team === 'you' ? -0.3 : 0.3));
    this.ball.vel.set(0, 0, 0);
    this.ball.active = false;
    this.ball.bouncesOnSide = 0;
    this.ball.isServeShot = true;
    this.ball.lastHitterTeam = null;
    this.ball.trailHistory = [];
    this.ball.trail.forEach((d) => { d.visible = false; });

    this.rallyCount = 0;
    this.handsCount = 0;
    this.aiServeTimer = 0.85;
    this.charging = false;
    this.chargeTime = 0;
    this.aimRing.visible = false;
    this.ui.setTimingVisible(false);
    this.ui.setServeHint(this.servingTeam === 'you');
  }

  // Ballistic arc solver with real Topspin / Slice (spinY) & Lateral Curve (spinX)!
  _launchBallTo(tx, tz, flightTime, trailColor = 0x38bdf8, targetY = 0.08, spinX = 0, spinY = 0) {
    const b = this.ball;
    const T = Math.max(0.32, flightTime);
    const effG = COURT.GRAVITY - spinY; // negative spinY = topspin dip; positive = backspin float
    b.spinX = spinX;
    b.spinY = spinY;
    b.vel.x = (tx - b.pos.x - 0.5 * spinX * T * T) / T;
    b.vel.z = (tz - b.pos.z) / T;
    b.vel.y = (targetY - b.pos.y + 0.5 * effG * T * T) / T;
    b.trailColor = trailColor;
    b.trail.forEach((d) => d.material.color.setHex(trailColor));

    // Calculate speed in km/h for HUD
    const speedMps = b.vel.length();
    const kmh = Math.round(speedMps * 3.6);
    this.ui.showSpeed(kmh);
  }

  // Compute where human player is aiming on opponent's court (-Z side)
  _getHumanAimTarget(shotType, powerRatio) {
    let tx = 0;
    let tz = -4.2;

    if (this.mouseActive) {
      this.raycaster.setFromCamera(this.mouseNdc, this.env.camera);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.floorPlane, hit)) {
        tx = THREE.MathUtils.clamp(hit.x, -COURT.HALF_WIDTH + 0.25, COURT.HALF_WIDTH - 0.25);
        tz = THREE.MathUtils.clamp(hit.z, -COURT.HALF_LENGTH + 0.25, -0.8);
      }
    } else {
      // Keyboard directional aiming!
      let ax = 0;
      let az = 0;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) ax -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) ax += 1;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) az -= 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) az += 1;
      if (this.courtFlipped) { ax = -ax; az = -az; }

      tx = ax * (COURT.HALF_WIDTH - 0.55);
      tz = shotType === 'dink' ? -1.45 : shotType === 'lob' ? -5.9 : (-3.8 + az * 2.1);
    }

    if (shotType === 'dink') {
      tz = THREE.MathUtils.clamp(tz, -COURT.KITCHEN - 0.35, -0.75);
    } else if (shotType === 'lob') {
      tz = THREE.MathUtils.clamp(tz, -COURT.HALF_LENGTH + 0.35, -4.6);
    } else if (powerRatio > 0.78) {
      // Overcharging pushes ball deeper (risk of going OUT!)
      tz -= (powerRatio - 0.72) * 4.5;
    }

    return { tx, tz };
  }

  // Execute a serve from human or AI
  _performServe(server) {
    const isYou = server.team === 'you';
    const targetZ = isYou ? -(COURT.HALF_LENGTH - 1.35) : (COURT.HALF_LENGTH - 1.35);
    // Diagonal service box!
    const targetX = -Math.sign(server.pos.x || 1) * (1.2 + (Math.random() - 0.5) * 0.9);

    this.ball.pos.set(server.pos.x, 1.05, server.pos.z + (isYou ? -0.35 : 0.35));
    this.ball.active = true;
    this.ball.lastHitterTeam = server.team;
    this.ball.lastHitterId = server.id;
    this.ball.bouncesOnSide = 0;
    this.ball.isServeShot = true;
    this.ball.serveTargetSideX = Math.sign(targetX);

    this._launchBallTo(targetX, targetZ, 0.98, 0xffd23f);
    server.visual.triggerSwing('forehand');
    this.sound.playPaddleHit(0.65, false);

    this.rallyCount = 1;
    this.state = 'playing';
    this.ui.setServeHint(false);
    this._updateHUD();
  }

  // Attempt to hit the ball as the human player
  _tryHumanHit(shotType, chargeRatio) {
    const human = this.getHuman();
    if (!human) return false;

    if (this.state === 'serve_wait' && this.servingTeam === 'you') {
      this._performServe(human);
      return true;
    }
    if (this.state !== 'playing') return false;

    const b = this.ball;
    if (b.lastHitterTeam === 'you') return false;

    // Generous arcade reach
    const dx = b.pos.x - human.pos.x;
    const dz = b.pos.z - human.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 1.85 || b.pos.y > 2.55 || b.pos.z < -0.2) return false;

    // Check Two-Bounce Rule on return of serve!
    if (this.rallyCount === 1 && b.bouncesOnSide === 0) {
      this._awardPoint('opp', pickRandom(CALLOUTS.twoBounce), 'coral');
      return true;
    }

    // Check Kitchen (Non-Volley Zone) Fault!
    if (b.bouncesOnSide === 0 && human.pos.z < COURT.KITCHEN - 0.08) {
      this._awardPoint('opp', pickRandom(CALLOUTS.kitchen), 'coral');
      return true;
    }

    // Determine shot quality from timing bar
    let isPerfect = false;
    let isOvercharged = false;
    let finalType = shotType;
    if (shotType !== 'lob') {
      if (chargeRatio < 0.24) {
        finalType = 'dink';
      } else if (chargeRatio <= 0.72) {
        finalType = b.pos.y > 1.35 && human.pos.z < 3.6 ? 'smash' : 'drive';
        isPerfect = chargeRatio >= 0.42 && chargeRatio <= 0.68;
      } else {
        finalType = 'drive';
        isOvercharged = true;
      }
    }

    const { tx, tz } = this._getHumanAimTarget(finalType === 'ulti' ? 'drive' : finalType, chargeRatio);
    let flightTime = 0.85;
    let trailColor = 0x38bdf8;
    let swingAnim = 'forehand';
    let spinX = 0;
    let spinY = 0;

    if (shotType === 'ulti') {
      // SIGNATURE CHARACTER ULTI SHOT!
      const uType = human.profile.ultiType || 'power';
      this.ultiMeter = 0;
      this.smashes++;
      this.perfectHits++;
      this.hitstopTimer = 0.065;
      this._triggerShake(0.24, 0.24);
      this.sound.playUltiSound();
      this.ui.showCallout(human.profile.ultiName || 'ULTI SMASH! 🔥', 'gold');

      if (uType === 'power') {
        flightTime = 0.42;
        trailColor = 0xff595e;
        spinY = -4.2; // Heavy topspin fire dive!
        swingAnim = 'smash';
      } else if (uType === 'curve') {
        flightTime = 0.66;
        trailColor = 0xc084fc;
        spinX = (tx >= 0 ? -1 : 1) * 7.8; // Wild banana curve!
        spinY = -2.2;
        swingAnim = 'forehand';
      } else {
        // 'drop' trick kitchen shot!
        flightTime = 0.78;
        trailColor = 0x38bdf8;
        spinY = 2.6; // Backspin float that dies in the kitchen!
        swingAnim = 'dink';
      }
      const ultiTz = uType === 'drop' ? -1.15 : tz;
      this._launchBallTo(tx, ultiTz, flightTime, trailColor, 0.08, spinX, spinY);
    } else {
      if (finalType === 'dink') {
        flightTime = 0.92;
        trailColor = 0x7dd3fc;
        swingAnim = 'dink';
        spinY = 1.4; // Soft backspin float
        if (Math.random() < 0.45) this.ui.showCallout(pickRandom(CALLOUTS.dink), 'sky');
      } else if (finalType === 'lob') {
        flightTime = 1.48;
        trailColor = 0xa78bfa;
        swingAnim = 'forehand';
        spinY = 0.8;
        this.ui.showCallout(pickRandom(CALLOUTS.lob), 'sky');
      } else if (finalType === 'smash') {
        flightTime = isPerfect ? 0.48 : 0.58;
        trailColor = 0xffd23f;
        swingAnim = 'smash';
        spinY = -3.0; // Dipping topspin smash!
        this.smashes++;
        if (isPerfect) this.perfectHits++;
        this.hitstopTimer = 0.04;
        this._triggerShake(0.18, 0.16);
        this.ui.showCallout(pickRandom(CALLOUTS.perfect), 'gold');
      } else {
        // Drive
        flightTime = isPerfect ? 0.58 : isOvercharged ? 0.54 : 0.72;
        trailColor = isPerfect ? 0xffd23f : 0x38bdf8;
        spinY = -1.8; // Crisp topspin drive
        spinX = (tx - human.pos.x) * 0.45; // Subtle directional curve!
        if (isPerfect) {
          this.perfectHits++;
          this.hitstopTimer = 0.03;
          this._triggerShake(0.1, 0.1);
          this.ui.showCallout('PERFECT!', 'gold');
        }
      }

      // Charge ULTI meter on every clean hit!
      this.ultiMeter = Math.min(100, this.ultiMeter + (isPerfect ? 34 : 20));

      // Stamina penalty adds slight inaccuracy when exhausted
      const fatigueJitter = this.stamina < 0.25 ? (Math.random() - 0.5) * 0.75 : 0;
      this._launchBallTo(tx + fatigueJitter, tz, flightTime / human.profile.powerBonus, trailColor, 0.08, spinX, spinY);
    }

    // Kitchen hands battle detector!
    if (b.bouncesOnSide === 0 && human.pos.z < 3.4) {
      this.handsCount++;
      if (this.handsCount === 3) {
        this.ui.showCallout(pickRandom(CALLOUTS.hands), 'gold');
      }
    } else {
      this.handsCount = 0;
    }

    b.lastHitterTeam = 'you';
    b.lastHitterId = human.id;
    b.bouncesOnSide = 0;
    b.isServeShot = false;
    this.rallyCount++;
    this.maxRally = Math.max(this.maxRally, this.rallyCount);

    human.visual.triggerSwing(swingAnim);
    this.sound.playPaddleHit(finalType === 'dink' ? 0.35 : isPerfect ? 1.0 : 0.72, isPerfect);
    this._updateHUD();
    return true;
  }

  _performAIHit(actor) {
    const b = this.ball;
    const isYouTeam = actor.team === 'you';
    const diff = isYouTeam ? DIFFICULTY.hard : DIFFICULTY[this.difficulty];
    const dir = isYouTeam ? -1 : 1; // target Z sign

    // Decide shot style based on character personality + court position
    const style = actor.profile.style;
    const isNearNet = Math.abs(actor.pos.z) < 3.2;
    let shot = 'drive';
    if (isNearNet && b.pos.y > 1.35 && Math.random() < 0.7) {
      shot = 'smash';
    } else if (isNearNet && (style === 'dinker' || Math.random() < 0.45)) {
      shot = 'dink';
    } else if (Math.random() < 0.14) {
      shot = 'lob';
    }

    // Pick target coordinates on opposing court
    let tx = (Math.random() * 2 - 1) * (COURT.HALF_WIDTH - 0.65);
    if (style === 'angler') {
      tx = (Math.random() < 0.5 ? -1 : 1) * (COURT.HALF_WIDTH - 0.45);
    }
    let tz = dir * (shot === 'dink' ? 1.45 : shot === 'lob' ? 5.65 : (3.6 + Math.random() * 2.2));

    // Add difficulty-based jitter & occasional realistic AI error
    tx += (Math.random() - 0.5) * diff.aimJitter;
    if (Math.random() < diff.errorChance) {
      // Occasional long or wide error!
      tz += dir * 1.45;
    }

    let flightTime = shot === 'dink' ? 0.94 : shot === 'lob' ? 1.45 : shot === 'smash' ? 0.56 : 0.76;
    flightTime /= diff.powerScale;

    const trailColor = shot === 'smash' ? 0xff595e : shot === 'dink' ? 0x7dd3fc : (isYouTeam ? 0x38bdf8 : 0xff924c);
    this._launchBallTo(tx, tz, flightTime, trailColor);

    if (b.bouncesOnSide === 0 && Math.abs(actor.pos.z) < 3.4) {
      this.handsCount++;
      if (this.handsCount === 3) this.ui.showCallout(pickRandom(CALLOUTS.hands), 'gold');
    } else {
      this.handsCount = 0;
    }

    b.lastHitterTeam = actor.team;
    b.lastHitterId = actor.id;
    b.bouncesOnSide = 0;
    b.isServeShot = false;
    this.rallyCount++;
    this.maxRally = Math.max(this.maxRally, this.rallyCount);

    actor.visual.triggerSwing(shot === 'smash' ? 'smash' : shot === 'dink' ? 'dink' : 'forehand');
    this.sound.playPaddleHit(shot === 'smash' ? 0.95 : shot === 'dink' ? 0.35 : 0.65, shot === 'smash');
    this._updateHUD();
  }

  _awardPoint(winnerTeam, reasonText, colorClass = 'lime') {
    if (this.state !== 'playing') return;
    this.state = 'point_pause';
    this.pointPauseTimer = 1.45;
    this.ball.active = false;
    this.charging = false;
    this.aimRing.visible = false;
    this.ui.setTimingVisible(false);

    const targetPoints = this.ruleMode === 'rally7' ? 7 : 11;
    const isSideOut = this.ruleMode === 'sideout11';

    let pointScored = false;
    if (!isSideOut) {
      // Rally scoring: winner always gets a point & serves next
      this.scores[winnerTeam]++;
      this.servingTeam = winnerTeam;
      pointScored = true;
    } else {
      // Authentic side-out scoring!
      if (winnerTeam === this.servingTeam) {
        this.scores[winnerTeam]++;
        pointScored = true;
      } else {
        if (this.mode === 'doubles' && this.serverNumber === 1) {
          this.serverNumber = 2;
          reasonText = '2ND SERVER!';
        } else {
          this.servingTeam = winnerTeam;
          this.serverNumber = 1;
          reasonText = pickRandom(CALLOUTS.sideOut);
        }
      }
    }

    const wonByYou = winnerTeam === 'you';
    this.ui.showCallout(reasonText || (wonByYou ? pickRandom(CALLOUTS.pointYou) : pickRandom(CALLOUTS.pointOpp)), colorClass);
    this.sound.playPoint(wonByYou);
    if (wonByYou) this.env.triggerCrowdCheer(1.3);

    this._updateHUD();

    // Check match win condition (win by 2)
    if (pointScored) {
      const y = this.scores.you;
      const o = this.scores.opp;
      if ((y >= targetPoints || o >= targetPoints) && Math.abs(y - o) >= 2) {
        this.pointPauseTimer = 0;
        this.state = 'gameover';
        this.env.triggerCrowdCheer(3.0);
        this.ui.showGameOver({
          won: y > o,
          youScore: y,
          oppScore: o,
          maxRally: this.maxRally,
          perfectHits: this.perfectHits,
          smashes: this.smashes,
        });
      }
    }
  }

  _triggerShake(amp, dur) {
    this.shakeAmp = amp;
    this.shakeTimer = dur;
  }

  _predictBallLanding() {
    const b = this.ball;
    // Solve y + vy*t - 0.5*g*t^2 = 0.25
    const a = 0.5 * COURT.GRAVITY;
    const B = -b.vel.y;
    const c = 0.25 - b.pos.y;
    const disc = B * B - 4 * a * c;
    if (disc < 0) return { x: b.pos.x, z: b.pos.z, t: 0.2 };
    const t = Math.max(0.05, (-B + Math.sqrt(disc)) / (2 * a));
    return {
      x: b.pos.x + b.vel.x * t,
      z: b.pos.z + b.vel.z * t,
      t,
    };
  }

  _updateBall(dt) {
    const b = this.ball;
    if (!b.active) {
      b.group.position.copy(b.pos);
      b.shadow.position.set(b.pos.x, 0.025, b.pos.z);
      return;
    }

    const prevZ = b.pos.z;
    // Apply gravity + topspin/slice vertical spin + lateral curve!
    b.vel.y -= (COURT.GRAVITY - b.spinY) * dt;
    b.vel.x += b.spinX * dt;
    b.pos.addScaledVector(b.vel, dt);

    // Check net plane crossing (z crosses 0)
    if ((prevZ > 0 && b.pos.z <= 0) || (prevZ < 0 && b.pos.z >= 0)) {
      if (b.pos.y < COURT.NET_HEIGHT + 0.04 && Math.abs(b.pos.x) < COURT.HALF_WIDTH + 0.25) {
        // Hit the net!
        this.sound.playNetHit();
        b.vel.z *= -0.25;
        b.vel.y = Math.min(b.vel.y, 0.5);
        const winner = b.lastHitterTeam === 'you' ? 'opp' : 'you';
        this._awardPoint(winner, pickRandom(CALLOUTS.net), winner === 'you' ? 'lime' : 'coral');
        return;
      }
    }

    // Check court floor bounce
    if (b.pos.y <= COURT.BALL_RADIUS) {
      b.pos.y = COURT.BALL_RADIUS;
      const bounceIntensity = Math.min(1, Math.abs(b.vel.y) / 10);
      b.vel.y = Math.abs(b.vel.y) * COURT.BOUNCE_RESTITUTION;
      b.vel.x *= 0.9;
      b.vel.z *= 0.9;
      b.spinX *= 0.25;
      b.spinY = 0;
      this.sound.playBounce(bounceIntensity);
      this._spawnBounceRipple(b.pos.x, b.pos.z, 0xeaff00);

      b.bouncesOnSide++;

      // First bounce: check IN or OUT!
      if (b.bouncesOnSide === 1) {
        const landedOnYouSide = b.pos.z > 0;
        const expectedReceiverSide = b.lastHitterTeam === 'you' ? false : true;

        const inWidth = Math.abs(b.pos.x) <= COURT.HALF_WIDTH + 0.14;
        const inLength = Math.abs(b.pos.z) <= COURT.HALF_LENGTH + 0.14;
        let isOut = !inWidth || !inLength || (landedOnYouSide !== expectedReceiverSide);

        // Serve must clear kitchen line!
        if (!isOut && b.isServeShot && Math.abs(b.pos.z) < COURT.KITCHEN - 0.06) {
          isOut = true;
        }

        if (isOut) {
          const winner = b.lastHitterTeam === 'you' ? 'opp' : 'you';
          this._awardPoint(winner, pickRandom(CALLOUTS.out), winner === 'you' ? 'lime' : 'coral');
          return;
        }
      } else if (b.bouncesOnSide >= 2) {
        // Double bounce! Point to last hitter!
        const winner = b.lastHitterTeam || 'you';
        this._awardPoint(
          winner,
          winner === 'you' ? pickRandom(CALLOUTS.pointYou) : pickRandom(CALLOUTS.pointOpp),
          winner === 'you' ? 'lime' : 'coral'
        );
        return;
      }
    }

    // Update visuals + trail
    b.group.position.copy(b.pos);
    b.shadow.position.set(b.pos.x, 0.025, b.pos.z);
    const sScale = Math.max(0.45, 1 - b.pos.y * 0.1);
    b.shadow.scale.set(sScale, sScale, 1);

    b.trailHistory.unshift(b.pos.clone());
    if (b.trailHistory.length > b.trail.length) b.trailHistory.pop();
    for (let i = 0; i < b.trail.length; i++) {
      const p = b.trailHistory[i];
      if (p) {
        b.trail[i].visible = true;
        b.trail[i].position.copy(p);
      }
    }
  }

  _updateHuman(dt) {
    const human = this.getHuman();
    if (!human) return;

    // Input direction
    let ix = this.touchMove.x;
    let iz = this.touchMove.z;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) ix -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) ix += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) iz -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) iz += 1;

    if (this.courtFlipped) { ix = -ix; iz = -iz; }

    const len = Math.hypot(ix, iz);
    if (len > 0.01) {
      ix /= len;
      iz /= len;
    }

    // Dash cooldown & active dash
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      ix = this.dashDir.x;
      iz = this.dashDir.y;
    }

    // Stamina drain when running hard or dashing; regen when standing/jogging
    const isMoving = len > 0.1;
    if (this.dashTimer > 0) {
      this.stamina = Math.max(0, this.stamina - dt * 0.55);
    } else if (isMoving) {
      this.stamina = Math.max(0.05, this.stamina - dt * 0.045);
    } else {
      this.stamina = Math.min(1, this.stamina + dt * 0.24);
    }

    const fatigueMult = 0.72 + 0.28 * this.stamina;
    const baseSpeed = 5.9 * human.profile.speedBonus * fatigueMult;
    const speed = this.dashTimer > 0 ? baseSpeed * 1.95 : (this.charging ? baseSpeed * 0.65 : baseSpeed);

    if (this.state === 'playing' || this.state === 'serve_wait') {
      human.pos.x += ix * speed * dt;
      human.pos.z += iz * speed * dt;

      // Keep human on their half of the covered court
      const minZ = this.state === 'serve_wait' && this.servingTeam === 'you'
        ? COURT.HALF_LENGTH + 0.15
        : 0.48;
      human.pos.x = THREE.MathUtils.clamp(human.pos.x, -COURT.HALF_WIDTH - 1.5, COURT.HALF_WIDTH + 1.5);
      human.pos.z = THREE.MathUtils.clamp(human.pos.z, minZ, COURT.HALF_LENGTH + 2.1);
    }

    // Face the net (or movement slightly)
    const targetRot = Math.PI + ix * 0.35;
    human.facingY += (targetRot - human.facingY) * Math.min(1, dt * 12);
    human.visual.root.position.copy(human.pos);
    human.visual.root.rotation.y = human.facingY;

    // Charge & timing bar update
    if (this.charging && this.state === 'playing') {
      this.chargeTime = Math.min(1.0, this.chargeTime + dt * 1.45);
      human.visual.setCharge(this.chargeTime);
      this.ui.setTimingVisible(true);
      this.ui.setTimingCursor(this.chargeTime);

      // Show 3D aim landing ring on opponent's court!
      const { tx, tz } = this._getHumanAimTarget(this.chargeTime < 0.24 ? 'dink' : 'drive', this.chargeTime);
      this.aimRing.visible = true;
      this.aimRing.position.set(tx, 0, tz);
    } else {
      human.visual.setCharge(0);
      this.aimRing.visible = false;
      this.ui.setTimingVisible(false);
    }

    // Swing buffer (forgiving timing if released just before ball reaches paddle)
    if (this.swingBuffer > 0) {
      this.swingBuffer -= dt;
      if (this.bufferedShot && this._tryHumanHit(this.bufferedShot.type, this.bufferedShot.charge)) {
        this.swingBuffer = 0;
        this.bufferedShot = null;
      }
    }

    // Kitchen warning on HUD
    this.ui.setKitchenWarning(this.state === 'playing' && human.pos.z < COURT.KITCHEN);
    this.ui.setStamina(this.stamina);

    human.visual.updateAnimation(dt, isMoving || this.dashTimer > 0 ? speed : 0, this.elapsed);
  }

  _updateAI(dt) {
    const b = this.ball;
    const landing = b.active ? this._predictBallLanding() : null;

    // Decide which AI on each team should chase the ball
    const ballComingToOpp = b.active && b.lastHitterTeam === 'you';
    const ballComingToYou = b.active && b.lastHitterTeam === 'opp';

    // Determine who covers the ball on 'you' team (let human take balls unless clearly on partner's side!)
    const human = this.getHuman();
    const partner = this.players.find((p) => p.role === 'partner');
    let partnerShouldChase = false;
    if (partner && ballComingToYou && landing) {
      const dHuman = Math.hypot(landing.x - human.pos.x, landing.z - human.pos.z);
      const dPartner = Math.hypot(landing.x - partner.pos.x, landing.z - partner.pos.z);
      partnerShouldChase = dPartner + 0.65 < dHuman;
    }

    // Determine which opponent chases in doubles
    const opps = this.players.filter((p) => p.team === 'opp');
    let chasingOppId = opps[0]?.id;
    if (opps.length === 2 && landing) {
      const d0 = Math.hypot(landing.x - opps[0].pos.x, landing.z - opps[0].pos.z);
      const d1 = Math.hypot(landing.x - opps[1].pos.x, landing.z - opps[1].pos.z);
      chasingOppId = d0 <= d1 ? opps[0].id : opps[1].id;
    }

    this.players.forEach((p) => {
      if (p.isHuman) return;

      const isYouTeam = p.team === 'you';
      const diff = isYouTeam ? DIFFICULTY.hard : DIFFICULTY[this.difficulty];
      const homeZ = isYouTeam
        ? (this.rallyCount >= 2 ? COURT.KITCHEN + 0.55 : COURT.HALF_LENGTH - 1.2)
        : (this.rallyCount >= 2 ? -(COURT.KITCHEN + 0.55) : -(COURT.HALF_LENGTH - 1.2));
      const homeX = this.mode === 'doubles' ? p.laneSign * 1.45 : 0;

      const shouldChase = isYouTeam ? partnerShouldChase : (ballComingToOpp && p.id === chasingOppId);

      if (this.state === 'playing' && shouldChase && landing) {
        // Respect two-bounce rule on return of serve by stepping back slightly
        let tz = landing.z;
        if (this.rallyCount === 1) {
          tz = isYouTeam ? Math.max(tz, 3.2) : Math.min(tz, -3.2);
        } else {
          // Stay just outside kitchen unless ball already bounced
          if (b.bouncesOnSide === 0) {
            tz = isYouTeam ? Math.max(tz, COURT.KITCHEN + 0.2) : Math.min(tz, -(COURT.KITCHEN + 0.2));
          }
        }
        p.aiTarget.set(
          THREE.MathUtils.clamp(landing.x, -COURT.HALF_WIDTH - 1.2, COURT.HALF_WIDTH + 1.2),
          0,
          isYouTeam
            ? THREE.MathUtils.clamp(tz, 0.7, COURT.HALF_LENGTH + 1.6)
            : THREE.MathUtils.clamp(tz, -(COURT.HALF_LENGTH + 1.6), -0.7)
        );
      } else {
        p.aiTarget.set(homeX, 0, homeZ);
      }

      // Move smoothly toward aiTarget
      const dx = p.aiTarget.x - p.pos.x;
      const dz = p.aiTarget.z - p.pos.z;
      const dist = Math.hypot(dx, dz);
      let moveSpd = 0;

      if (this.state === 'playing' && dist > 0.12) {
        moveSpd = Math.min(diff.moveSpeed * p.profile.speedBonus, dist / dt);
        p.pos.x += (dx / dist) * moveSpd * dt;
        p.pos.z += (dz / dist) * moveSpd * dt;
      }

      p.facingY = isYouTeam ? Math.PI : 0;
      p.visual.root.position.copy(p.pos);
      p.visual.root.rotation.y = p.facingY;
      p.visual.updateAnimation(dt, moveSpd, this.elapsed);

      // AI hit check
      if (this.state === 'playing' && shouldChase && b.active && b.lastHitterTeam !== p.team) {
        const bDist = Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z);
        const onMyHalf = isYouTeam ? b.pos.z > 0.2 : b.pos.z < -0.2;
        const canVolley = this.rallyCount > 1 && Math.abs(p.pos.z) >= COURT.KITCHEN;
        const readyForBounce = b.bouncesOnSide >= 1 || canVolley;

        if (onMyHalf && readyForBounce && bDist < 1.38 && b.pos.y < 2.2) {
          this._performAIHit(p);
        }
      }
    });
  }

  _updateCamera(dt) {
    const cam = this.env.camera;
    const human = this.getHuman();
    const flip = this.courtFlipped ? -1 : 1;

    let desiredPos = new THREE.Vector3();
    let desiredLook = new THREE.Vector3(0, 0.8, 0);

    if (this.state === 'menu') {
      // Centered pro mobile lobby camera showcasing hero on glowing pedestal!
      const sway = Math.sin(this.elapsed * 0.45) * 0.35;
      desiredPos.set(sway, 1.95, 8.35);
      desiredLook.set(0, 1.12, 4.4);
    } else {
      const mode = CAMERA_MODES[this.camModeIdx];
      this.env.setRoofVisible(mode !== 'HIGH');
      if (mode === 'COURT') {
        desiredPos.set(
          (human ? human.pos.x * 0.18 : 0),
          7.4,
          16.2 * flip
        );
        desiredLook.set(0, 0.5, 1.45 * flip);
      } else if (mode === 'FOLLOW' && human) {
        desiredPos.set(
          human.pos.x * 0.72,
          4.25,
          human.pos.z + 6.8 * flip
        );
        desiredLook.set(human.pos.x * 0.3, 0.85, -0.8 * flip);
      } else {
        // HIGH overview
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

  _updateRipples(dt) {
    for (let i = this.bounceRipples.length - 1; i >= 0; i--) {
      const r = this.bounceRipples[i];
      r.age += dt;
      const t = r.age / r.maxAge;
      if (t >= 1) {
        this.env.scene.remove(r.mesh);
        this.bounceRipples.splice(i, 1);
      } else {
        const s = 1 + t * 3.2;
        r.mesh.scale.set(s, s, 1);
        r.mesh.material.opacity = (1 - t) * 0.75;
      }
    }
  }

  _updateHUD() {
    this.env.updateRallyBoard(this.rallyCount);
    this.ui.updateScoreboard({
      mode: this.mode,
      ruleMode: this.ruleMode,
      scores: this.scores,
      servingTeam: this.servingTeam,
      serverNumber: this.serverNumber,
      serveSide: this.serveSide,
      rallyCount: this.rallyCount,
      ultiMeter: this.ultiMeter,
      playerName: this.customPlayerName || this.getHuman()?.profile.name || 'IKAW',
    });
  }

  // PUBLIC INPUT HANDLERS
  beginCharge() {
    this.sound.init();
    if (this.state === 'serve_wait' && this.servingTeam === 'you') {
      this._performServe(this.getHuman());
      return;
    }
    if (this.state !== 'playing') return;
    this.charging = true;
    this.chargeTime = 0;
  }

  releaseCharge() {
    if (!this.charging) return;
    const ratio = this.chargeTime;
    this.charging = false;
    this.chargeTime = 0;

    const shotType = ratio < 0.24 ? 'dink' : 'drive';
    if (!this._tryHumanHit(shotType, ratio)) {
      this.swingBuffer = 0.22;
      this.bufferedShot = { type: shotType, charge: ratio };
    }
  }

  triggerLob() {
    this.sound.init();
    if (this.state !== 'playing') return;
    if (!this._tryHumanHit('lob', 0.5)) {
      this.swingBuffer = 0.22;
      this.bufferedShot = { type: 'lob', charge: 0.5 };
    }
  }

  triggerUlti() {
    this.sound.init();
    if (this.state !== 'playing' || this.ultiMeter < 100) return;
    if (!this._tryHumanHit('ulti', 0.55)) {
      this.swingBuffer = 0.28;
      this.bufferedShot = { type: 'ulti', charge: 0.55 };
    }
  }

  triggerDash() {
    if (this.state !== 'playing' || this.dashCooldown > 0 || this.stamina < 0.2) return;
    let ix = this.touchMove.x;
    let iz = this.touchMove.z;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) ix -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) ix += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) iz -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) iz += 1;
    if (this.courtFlipped) { ix = -ix; iz = -iz; }

    const len = Math.hypot(ix, iz);
    if (len < 0.1) return;
    this.dashDir.set(ix / len, iz / len);
    this.dashTimer = 0.16;
    this.dashCooldown = 0.55;
    this.sound.playDashSqueak();
  }

  cycleCamera() {
    this.camModeIdx = (this.camModeIdx + 1) % CAMERA_MODES.length;
    return CAMERA_MODES[this.camModeIdx];
  }

  flipCourt() {
    this.courtFlipped = !this.courtFlipped;
    this.env.setNearHoopVisible(this.courtFlipped);
  }

  togglePause() {
    if (this.state === 'playing' || this.state === 'serve_wait') {
      this.prevStateBeforePause = this.state;
      this.state = 'paused';
      this.ui.setPaused(true);
    } else if (this.state === 'paused') {
      this.state = this.prevStateBeforePause;
      this.ui.setPaused(false);
    }
  }

  returnToMenu() {
    this.state = 'menu';
    this.charging = false;
    this.aimRing.visible = false;
    this.setupRoster(true);
  }

  // MAIN TICK
  update(rawDt) {
    const clampedDt = Math.min(rawDt, 0.05);
    this.elapsed += clampedDt;

    this.env.updateEnvironment(clampedDt, this.elapsed);
    this._updateRipples(clampedDt);

    if (this.state === 'paused') {
      this.env.renderer.render(this.env.scene, this.env.camera);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= clampedDt;
      this.env.renderer.render(this.env.scene, this.env.camera);
      return;
    }

    // Slight slow-motion while holding to aim! (just like Pixel Pickleball!)
    const timeScale = this.charging && this.state === 'playing' ? 0.55 : 1.0;
    const dt = clampedDt * timeScale;

    if (this.state === 'menu' || this.state === 'gameover') {
      this.players.forEach((p) => p.visual.updateAnimation(clampedDt, 0, this.elapsed));
    } else if (this.state === 'point_pause') {
      this.pointPauseTimer -= clampedDt;
      this.players.forEach((p) => p.visual.updateAnimation(clampedDt, 0, this.elapsed));
      if (this.pointPauseTimer <= 0) {
        this.state = 'serve_wait';
        this._positionForServe();
        this._updateHUD();
      }
    } else if (this.state === 'serve_wait') {
      this._updateHuman(dt);
      this.players.forEach((p) => {
        if (!p.isHuman) p.visual.updateAnimation(dt, 0, this.elapsed);
      });
      this._updateBall(dt);

      if (this.servingTeam === 'opp') {
        this.aiServeTimer -= clampedDt;
        if (this.aiServeTimer <= 0) {
          const oppServer = this.players.find((p) => p.role === 'opp1');
          if (oppServer) this._performServe(oppServer);
        }
      }
    } else if (this.state === 'playing') {
      this._updateHuman(dt);
      this._updateAI(dt);
      this._updateBall(dt);
    }

    this._updateCamera(clampedDt);
    this.env.renderer.render(this.env.scene, this.env.camera);
  }
}
