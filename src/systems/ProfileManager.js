import { SaveManager } from './SaveManager.js';

const PROFILE_KEY = 'brgy_pickleball_profile';
const NAME_KEY = 'brgy_pickleball_name';

export class ProfileManager {
  constructor() {
    const saved = SaveManager.loadJSON(PROFILE_KEY, {});
    this.data = {
      wins: saved.wins || 0,
      losses: saved.losses || 0,
      trophies: saved.trophies || 0,
      coins: saved.coins ?? 250,
      xp: saved.xp ?? 35,
      lastClaimDate: saved.lastClaimDate || '',
      ownedPaddles: saved.ownedPaddles || ['default'],
      equippedPaddle: saved.equippedPaddle || 'default',
    };
    this.customName = SaveManager.loadString(NAME_KEY, '');
  }

  save() {
    SaveManager.saveJSON(PROFILE_KEY, this.data);
  }

  setCustomName(name) {
    this.customName = name.trim();
    SaveManager.saveString(NAME_KEY, this.customName);
  }

  recordMatch(won, rewards) {
    if (won) this.data.wins++;
    else this.data.losses++;
    this.data.coins += rewards.coins;
    this.data.trophies += rewards.trophies;
    this.data.xp += rewards.xp;
    this.save();
  }

  canClaimDaily() {
    const today = new Date().toISOString().slice(0, 10);
    return this.data.lastClaimDate !== today;
  }

  claimDaily() {
    if (!this.canClaimDaily()) return false;
    this.data.lastClaimDate = new Date().toISOString().slice(0, 10);
    this.data.coins += 100;
    this.data.trophies += 15;
    this.data.xp += 25;
    this.save();
    return true;
  }

  ownsPaddle(paddleId) {
    return this.data.ownedPaddles.includes(paddleId);
  }

  equipPaddle(paddleId) {
    if (!this.ownsPaddle(paddleId)) return false;
    this.data.equippedPaddle = paddleId;
    this.save();
    return true;
  }

  buyAndEquipPaddle(paddle) {
    if (this.ownsPaddle(paddle.id)) {
      this.equipPaddle(paddle.id);
      return 'equipped';
    }
    if (this.data.coins < paddle.price) return 'insufficient';
    this.data.coins -= paddle.price;
    this.data.ownedPaddles.push(paddle.id);
    this.data.equippedPaddle = paddle.id;
    this.save();
    return 'purchased';
  }
}
