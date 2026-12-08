// Match simulation: possession, passing, shooting, pressing, stamina, clock and goals.
import { BALL_RADIUS, GOAL, PITCH, PLAYER_RADIUS, TEAMS, clamp, distance, makeRandom } from "./config.js";
import { anchorFor, createPlayers, resetFormation } from "./teams.js";

export class Match {
  constructor() {
    this.random = makeRandom(918273);
    this.players = createPlayers();
    this.ball = { x: PITCH.centerX, y: PITCH.centerY, vx: 0, vy: 0, z: 0, vz: 0, spin: 0 };
    this.score = [0, 0];
    this.phase = "menu";
    this.paused = false;
    this.matchLength = 120;
    this.timeLeft = 120;
    this.level = 1;
    this.ownerId = null;
    this.controlledId = 3;
    this.lastTouchTeam = 0;
    this.banner = "SENJA DERBY";
    this.bannerSub = "Press Kick off or Enter";
    this.bannerTimer = 999;
    this.goalTimer = 0;
    this.setPieceTimer = 0;
    this.pressTimer = 0;
    this.shotCharge = 0;
    this.wasShootHeld = false;
    this.crowd = 0.25;
    this.confetti = [];
    this.stats = { shots: [0, 0], passes: [0, 0], tackles: [0, 0] };
    resetFormation(this.players, 0);
  }

  player(id) { return this.players.find((p) => p.id === id); }
  owner() { return this.ownerId === null ? null : this.player(this.ownerId); }
  controlled() { return this.player(this.controlledId); }
  elapsed() { return this.matchLength - this.timeLeft; }
  displayClock() {
    const matchSeconds = Math.floor((this.elapsed() / this.matchLength) * 90 * 60);
    const minute = Math.min(90, Math.floor(matchSeconds / 60));
    const second = matchSeconds % 60;
    return `${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}`;
  }

  startMatch(length = this.matchLength, level = this.level) {
    this.matchLength = length;
    this.level = level;
    this.timeLeft = length;
    this.score = [0, 0];
    this.stats = { shots: [0, 0], passes: [0, 0], tackles: [0, 0] };
    for (const p of this.players) p.stamina = 1;
    this.kickoff(0, "KICK OFF", "Kota Biru to play — shape the move, do not just chase");
  }

  kickoff(team, banner = "KICK OFF", sub = "") {
    const striker = resetFormation(this.players, team);
    this.ball = { x: PITCH.centerX, y: PITCH.centerY, vx: 0, vy: 0, z: 0, vz: 0, spin: 0 };
    this.ownerId = striker.id;
    this.lastTouchTeam = team;
    if (team === 0) this.controlledId = striker.id;
    this.phase = "play";
    this.paused = false;
    this.shotCharge = 0;
    this.setBanner(banner, sub, 1.6);
  }

  setBanner(text, sub = "", seconds = 1.6) {
    this.banner = text;
    this.bannerSub = sub;
    this.bannerTimer = seconds;
  }

  update(dt, input, audio) {
    this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    this.crowd = Math.max(0.22, this.crowd - dt * 0.22);
    this.updateConfetti(dt);
    if (this.paused || this.phase === "menu" || this.phase === "fulltime") return;
    if (this.phase === "goal") {
      this.goalTimer -= dt;
      this.updateBall(dt, audio, true);
      if (this.goalTimer <= 0) this.kickoff(this.lastScorer === 0 ? 1 : 0, "RESTART", "The crowd is still bouncing");
      return;
    }
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.phase = "fulltime";
      const winner = this.score[0] === this.score[1] ? "DRAW AT THE STREET FINAL" : `${TEAMS[this.score[0] > this.score[1] ? 0 : 1].name} WIN`;
      this.setBanner("FULL TIME", `${winner} · ${this.score[0]}-${this.score[1]} · Press Enter to play again`, 999);
      this.crowd = 1;
      audio.whistle(true);
      return;
    }
    this.setPieceTimer = Math.max(0, this.setPieceTimer - dt);
    this.pressTimer = Math.max(0, this.pressTimer - dt);
    if (input.wasPressed("e")) this.switchPlayer();
    if (input.wasPressed("q")) {
      this.pressTimer = 2.2;
      this.setBanner("PRESS!", "Nearest blue shirt hunts the ball", 0.75);
    }
    this.handleControlled(dt, input, audio);
    for (const player of this.players) {
      player.kickCooldown = Math.max(0, player.kickCooldown - dt);
      player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
      player.dive = Math.max(0, player.dive - dt * 2.4);
      if (player.id !== this.controlledId) this.updateAiPlayer(player, dt, audio);
      this.integratePlayer(player, dt);
    }
    this.updateBall(dt, audio, false);
    this.tryPickup(audio);
  }

  handleControlled(dt, input, audio) {
    const player = this.controlled();
    const axis = input.axis();
    const hasBall = this.ownerId === player.id;
    const sprinting = input.sprint && axis.moving && player.stamina > 0.04;
    const base = hasBall ? 218 : 242;
    const speed = base * player.pace * (sprinting ? 1.38 : 1) * (0.72 + player.stamina * 0.28);
    player.vx = axis.x * speed;
    player.vy = axis.y * speed;
    if (axis.moving) player.facing = axis.x < -0.1 ? -1 : axis.x > 0.1 ? 1 : player.facing;
    this.drainStamina(player, dt, sprinting ? 0.16 : axis.moving ? -0.018 : -0.045);

    if (input.wasPressed(" ") || input.wasPressed("j")) {
      if (hasBall) this.passBall(player, input, audio);
      else this.tackle(player, audio);
    }
    if (hasBall && input.shootHeld) {
      this.shotCharge = clamp(this.shotCharge + dt * 1.15, 0, 1);
      player.vx *= 0.45;
      player.vy *= 0.45;
    }
    if (hasBall && this.wasShootHeld && !input.shootHeld && this.shotCharge > 0.04) {
      this.shootBall(player, input.mouse, 0.35 + this.shotCharge * 0.85, audio);
      this.shotCharge = 0;
    }
    if (!hasBall) this.shotCharge = 0;
    this.wasShootHeld = input.shootHeld;
  }

  drainStamina(player, dt, rate) {
    player.stamina = clamp(player.stamina - rate * dt, 0, 1);
  }

  switchPlayer() {
    const blues = this.players.filter((p) => p.team === 0 && p.role !== "GK");
    blues.sort((a, b) => distance(a, this.ball) - distance(b, this.ball));
    const next = blues.find((p) => p.id !== this.controlledId) ?? blues[0];
    this.controlledId = next.id;
    this.setBanner(next.name.toUpperCase(), "You control the highlighted shirt", 0.65);
  }

  passBall(player, input, audio) {
    const mates = this.players.filter((p) => p.team === player.team && p.id !== player.id && p.role !== "GK");
    const axis = input?.axis?.() ?? { x: TEAMS[player.team].attackDir, y: 0, moving: false };
    const aim = axis.moving ? axis : { x: TEAMS[player.team].attackDir, y: 0 };
    let best = mates[0];
    let bestScore = -Infinity;
    for (const mate of mates) {
      const dx = mate.x - player.x;
      const dy = mate.y - player.y;
      const len = Math.hypot(dx, dy) || 1;
      const alignment = (dx / len) * aim.x + (dy / len) * aim.y;
      const forward = ((mate.x - player.x) * TEAMS[player.team].attackDir) / PITCH.width;
      const openness = Math.min(...this.players.filter((p) => p.team !== player.team).map((p) => distance(p, mate)));
      const score = alignment * 3 + forward * 1.4 + openness / 260 - len / 900;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    const lead = 0.32;
    const tx = best.x + best.vx * lead;
    const ty = best.y + best.vy * lead;
    const dx = tx - this.ball.x;
    const dy = ty - this.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    const speed = clamp(len * 2.15, 330, 620);
    this.ball.vx = (dx / len) * speed;
    this.ball.vy = (dy / len) * speed;
    this.ball.vz = 0;
    this.ball.z = 0;
    this.ownerId = null;
    this.lastTouchTeam = player.team;
    player.kickCooldown = 0.38;
    best.kickCooldown = 0;
    this.stats.passes[player.team]++;
    if (player.team === 0) this.controlledId = best.id;
    audio.kick(0.35);
  }

  shootBall(player, target, power, audio) {
    const goalX = player.team === 0 ? PITCH.right + 18 : PITCH.left - 18;
    const aimY = target && player.team === 0 ? clamp(target.y, PITCH.centerY - GOAL.halfHeight, PITCH.centerY + GOAL.halfHeight) : PITCH.centerY + (this.random() - 0.5) * 82;
    const dx = goalX - this.ball.x;
    const dy = aimY - this.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    const speed = 560 + power * 520;
    this.ball.vx = (dx / len) * speed;
    this.ball.vy = (dy / len) * speed;
    this.ball.vz = 95 + power * 150;
    this.ball.spin = (aimY - PITCH.centerY) / 90;
    this.ownerId = null;
    this.lastTouchTeam = player.team;
    player.kickCooldown = 0.55;
    this.stats.shots[player.team]++;
    this.crowd = Math.min(1, this.crowd + 0.35);
    audio.kick(power);
  }

  tackle(player, audio) {
    if (player.tackleCooldown > 0) return;
    player.tackleCooldown = 0.75;
    this.drainStamina(player, 1, 0.035);
    const owner = this.owner();
    const dx = this.ball.x - player.x;
    const dy = this.ball.y - player.y;
    const len = Math.hypot(dx, dy) || 1;
    player.vx += (dx / len) * 330;
    player.vy += (dy / len) * 330;
    if (owner && owner.team !== player.team && len < 58) {
      const chance = 0.42 + player.stamina * 0.38;
      if (this.random() < chance) {
        this.ownerId = player.id;
        this.lastTouchTeam = player.team;
        owner.kickCooldown = 0.45;
        this.stats.tackles[player.team]++;
        this.setBanner("WON IT BACK", `${player.name} steps in cleanly`, 0.9);
        audio.kick(0.25);
      } else {
        this.ball.vx = (dx / len) * 260;
        this.ball.vy = (dy / len) * 260;
        this.ownerId = null;
        this.setBanner("LOOSE BALL", "Second ball — who reacts first?", 0.8);
      }
    }
  }

  updateAiPlayer(player, dt, audio) {
    const owner = this.owner();
    const myTeamHasBall = owner?.team === player.team;
    const anchor = anchorFor(player, this.ball);
    let target = anchor;
    let speedScale = 0.78;
    let sprint = false;

    if (player.role === "GK") {
      const goalX = player.team === 0 ? PITCH.left + 34 : PITCH.right - 34;
      const ballThreat = player.team === 0 ? this.ball.x < PITCH.left + 330 : this.ball.x > PITCH.right - 330;
      target = { x: goalX + (ballThreat ? TEAMS[player.team].attackDir * 26 : 0), y: clamp(this.ball.y, PITCH.centerY - 72, PITCH.centerY + 72) };
      speedScale = ballThreat ? 1.08 : 0.72;
      if (owner && owner.team !== player.team && distance(player, this.ball) < 120) {
        target = { x: this.ball.x, y: this.ball.y };
        player.dive = 1;
        sprint = true;
      }
    } else if (owner?.id === player.id) {
      this.aiWithBall(player, dt, audio);
      return;
    } else if (!owner) {
      const chasers = this.players.filter((p) => p.team === player.team && p.role !== "GK" && p.id !== this.controlledId)
        .sort((a, b) => distance(a, this.ball) - distance(b, this.ball));
      if (chasers[0]?.id === player.id) { target = this.ball; speedScale = 1.02; sprint = true; }
    } else if (myTeamHasBall) {
      const run = player.role === "FW" ? 120 : player.role === "MF" ? 70 : 24;
      target = {
        x: clamp(anchor.x + TEAMS[player.team].attackDir * run, PITCH.left + 35, PITCH.right - 35),
        y: anchor.y + Math.sin(this.elapsed() * 0.7 + player.id) * 22,
      };
      speedScale = 0.88;
    } else {
      const pressers = this.players.filter((p) => p.team === player.team && p.role !== "GK" && p.id !== this.controlledId)
        .sort((a, b) => distance(a, owner) - distance(b, owner));
      const shouldPress = pressers[0]?.id === player.id || (player.team === 0 && this.pressTimer > 0 && pressers[1]?.id === player.id) || (player.team === 1 && pressers[1]?.id === player.id && distance(player, owner) < 260);
      if (shouldPress) { target = owner; speedScale = player.team === 1 ? this.level : 1; sprint = true; }
      else target = { x: (anchor.x + owner.x) / 2, y: (anchor.y + owner.y) / 2 };
    }
    this.moveToward(player, target, dt, speedScale, sprint);
  }

  aiWithBall(player, dt, audio) {
    const goal = { x: player.team === 0 ? PITCH.right : PITCH.left, y: PITCH.centerY };
    const nearestOpponent = Math.min(...this.players.filter((p) => p.team !== player.team).map((p) => distance(p, player)));
    const distanceToGoal = Math.abs(goal.x - player.x);
    player.decision = (player.decision ?? 0) - dt;
    if (player.decision <= 0) {
      player.decision = 0.45 + this.random() * 0.5;
      if (distanceToGoal < 330 && this.random() < 0.72) {
        this.shootBall(player, goal, 0.55 + this.random() * 0.4, audio);
        return;
      }
      if (nearestOpponent < 105 && this.random() < 0.78) {
        this.passBall(player, null, audio);
        return;
      }
    }
    const weave = Math.sin(this.elapsed() * 2.1 + player.id * 2) * 90;
    this.moveToward(player, { x: goal.x, y: PITCH.centerY + weave }, dt, player.team === 1 ? this.level * 0.94 : 0.92, nearestOpponent < 150);
  }

  moveToward(player, target, dt, speedScale = 1, sprint = false) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const len = Math.hypot(dx, dy);
    if (len < 6) { player.vx *= 0.7; player.vy *= 0.7; return; }
    const speed = 228 * player.pace * speedScale * (sprint && player.stamina > 0.05 ? 1.3 : 1) * (0.72 + player.stamina * 0.28);
    player.vx = (dx / len) * Math.min(speed, len * 4);
    player.vy = (dy / len) * Math.min(speed, len * 4);
    if (Math.abs(dx) > 4) player.facing = dx < 0 ? -1 : 1;
    this.drainStamina(player, dt, sprint ? 0.11 : -0.016);
  }

  integratePlayer(player, dt) {
    player.x = clamp(player.x + player.vx * dt, PITCH.left - 18, PITCH.right + 18);
    player.y = clamp(player.y + player.vy * dt, PITCH.top - 8, PITCH.bottom + 8);
    player.runPhase += Math.hypot(player.vx, player.vy) * dt * 0.055;
    for (const other of this.players) {
      if (other.id <= player.id) continue;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const len = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 1.55;
      if (len > 0 && len < min) {
        const push = (min - len) / 2;
        player.x -= (dx / len) * push;
        player.y -= (dy / len) * push;
        other.x += (dx / len) * push;
        other.y += (dy / len) * push;
      }
    }
  }

  updateBall(dt, audio, celebration) {
    const owner = this.owner();
    if (owner && !celebration) {
      const dribble = 24 + Math.hypot(owner.vx, owner.vy) * 0.035;
      this.ball.x = owner.x + owner.facing * dribble;
      this.ball.y = owner.y + 13;
      this.ball.vx = owner.vx;
      this.ball.vy = owner.vy;
      this.ball.z = Math.max(0, this.ball.z - dt * 160);
      return;
    }
    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;
    this.ball.vy += this.ball.spin * dt * 42;
    this.ball.z += this.ball.vz * dt;
    this.ball.vz -= 430 * dt;
    if (this.ball.z <= 0) {
      this.ball.z = 0;
      this.ball.vz = Math.abs(this.ball.vz) > 90 ? Math.abs(this.ball.vz) * 0.38 : 0;
    }
    const friction = this.ball.z > 4 ? 0.985 : 0.94;
    const frameFriction = Math.pow(friction, dt * 60);
    this.ball.vx *= frameFriction;
    this.ball.vy *= frameFriction;
    if (Math.hypot(this.ball.vx, this.ball.vy) < 7) { this.ball.vx = 0; this.ball.vy = 0; }
    this.collidePosts();
    if (!celebration) this.checkBoundaries(audio);
  }

  collidePosts() {
    const posts = [
      { x: PITCH.left, y: PITCH.centerY - GOAL.halfHeight },
      { x: PITCH.left, y: PITCH.centerY + GOAL.halfHeight },
      { x: PITCH.right, y: PITCH.centerY - GOAL.halfHeight },
      { x: PITCH.right, y: PITCH.centerY + GOAL.halfHeight },
    ];
    for (const post of posts) {
      const dx = this.ball.x - post.x;
      const dy = this.ball.y - post.y;
      const len = Math.hypot(dx, dy);
      if (len > 0 && len < BALL_RADIUS + 5) {
        this.ball.x = post.x + (dx / len) * (BALL_RADIUS + 5);
        this.ball.y = post.y + (dy / len) * (BALL_RADIUS + 5);
        const dot = this.ball.vx * (dx / len) + this.ball.vy * (dy / len);
        if (dot < 0) {
          this.ball.vx -= 1.75 * dot * (dx / len);
          this.ball.vy -= 1.75 * dot * (dy / len);
          this.setBanner("OFF THE POST!", "So close the crowd felt it", 1.1);
          this.crowd = 1;
        }
      }
    }
  }

  checkBoundaries(audio) {
    const inGoalMouth = Math.abs(this.ball.y - PITCH.centerY) < GOAL.halfHeight - 4;
    if (this.ball.x > PITCH.right + 8 && inGoalMouth) return this.scoreGoal(0, audio);
    if (this.ball.x < PITCH.left - 8 && inGoalMouth) return this.scoreGoal(1, audio);
    if (this.ball.y < PITCH.top - 6 || this.ball.y > PITCH.bottom + 6) {
      const team = this.lastTouchTeam === 0 ? 1 : 0;
      this.ball.y = clamp(this.ball.y, PITCH.top + 18, PITCH.bottom - 18);
      this.ball.x = clamp(this.ball.x, PITCH.left + 50, PITCH.right - 50);
      this.giveSetPiece(team, "THROW-IN", `${TEAMS[team].name} ball`);
      return;
    }
    if (this.ball.x < PITCH.left - 8 || this.ball.x > PITCH.right + 8) {
      const defendingTeam = this.ball.x < PITCH.left ? 0 : 1;
      const attackingTeam = defendingTeam === 0 ? 1 : 0;
      if (this.lastTouchTeam === defendingTeam) {
        this.ball.x = defendingTeam === 0 ? PITCH.left + 46 : PITCH.right - 46;
        this.ball.y = this.ball.y < PITCH.centerY ? PITCH.top + 42 : PITCH.bottom - 42;
        this.giveSetPiece(attackingTeam, "CORNER", "Whip it into the mixer");
      } else {
        const keeper = this.players.find((p) => p.team === defendingTeam && p.role === "GK");
        this.ball.x = keeper.x + TEAMS[defendingTeam].attackDir * 30;
        this.ball.y = keeper.y;
        this.giveSetPiece(defendingTeam, "GOAL KICK", "Keeper restarts the move", keeper);
      }
    }
  }

  giveSetPiece(team, title, sub, preferred = null) {
    const candidates = this.players.filter((p) => p.team === team && p.role !== "GK").sort((a, b) => distance(a, this.ball) - distance(b, this.ball));
    const taker = preferred ?? candidates[0];
    taker.x = this.ball.x - TEAMS[team].attackDir * 22;
    taker.y = this.ball.y;
    this.ball.vx = 0; this.ball.vy = 0; this.ball.z = 0; this.ball.vz = 0;
    this.ownerId = taker.id;
    this.lastTouchTeam = team;
    if (team === 0) this.controlledId = taker.id;
    this.setPieceTimer = 0.7;
    this.setBanner(title, sub, 1.15);
  }

  scoreGoal(team, audio) {
    this.score[team]++;
    this.lastScorer = team;
    this.phase = "goal";
    this.goalTimer = 2.6;
    this.ownerId = null;
    this.ball.vx *= 0.22;
    this.ball.vy *= 0.22;
    this.crowd = 1;
    this.setBanner(team === 0 ? "GOAL! KOTA BIRU" : "GOAL! SENJA MERAH", `${this.score[0]}-${this.score[1]} · the street end erupts`, 2.6);
    for (let i = 0; i < 130; i++) {
      this.confetti.push({
        x: PITCH.centerX + (this.random() - 0.5) * 760,
        y: 70 + this.random() * 80,
        vx: (this.random() - 0.5) * 90,
        vy: 70 + this.random() * 170,
        size: 4 + this.random() * 7,
        hue: [48, 205, 355, 130][i % 4],
        life: 2.4 + this.random(),
        spin: this.random() * 6.28,
      });
    }
    audio.crowdGoal();
    audio.whistle(false);
  }

  tryPickup(audio) {
    if (this.ownerId !== null || this.setPieceTimer > 0) return;
    const speed = Math.hypot(this.ball.vx, this.ball.vy);
    const sorted = [...this.players].sort((a, b) => distance(a, this.ball) - distance(b, this.ball));
    for (const player of sorted) {
      if (player.kickCooldown > 0) continue;
      const reach = player.role === "GK" ? 42 : 31;
      if (distance(player, this.ball) > reach) continue;
      if (player.role === "GK" && speed > 520 && this.ball.z > 18) continue;
      if (speed > 760 && this.random() < 0.55) continue;
      this.ownerId = player.id;
      this.lastTouchTeam = player.team;
      this.ball.vx = 0; this.ball.vy = 0; this.ball.z = 0;
      if (player.team === 0) this.controlledId = player.id;
      if (player.role === "GK") this.setBanner("CLAIMED BY THE KEEPER", `${player.name} reads it all the way`, 0.9);
      audio.kick(0.12);
      break;
    }
  }

  updateConfetti(dt) {
    for (const piece of this.confetti) {
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.vy += 55 * dt;
      piece.spin += dt * 7;
      piece.life -= dt;
    }
    this.confetti = this.confetti.filter((piece) => piece.life > 0 && piece.y < 730);
  }

  // Deterministic poses used for the maker's screenshots; each is a real game state.
  applyScene(scene) {
    this.startMatch(120, 1);
    if (scene === "attack") {
      this.score = [1, 1];
      this.timeLeft = 120 - (67 / 90) * 120;
      const striker = this.player(4);
      striker.x = 930; striker.y = 318; striker.facing = 1;
      this.ownerId = striker.id;
      this.controlledId = striker.id;
      this.ball.x = 962; this.ball.y = 332;
      this.shotCharge = 0.68;
      const mate = this.player(5); mate.x = 1015; mate.y = 500;
      const mid = this.player(3); mid.x = 790; mid.y = 405;
      const defender = this.player(11); defender.x = 1010; defender.y = 285;
      const defender2 = this.player(12); defender2.x = 1045; defender2.y = 455;
      const keeper = this.player(10); keeper.x = 1168; keeper.y = 382; keeper.dive = 0.45;
      this.setBanner("COUNTER ATTACK", "Hold mouse to charge the shot", 999);
    } else if (scene === "goal") {
      this.score = [2, 1];
      this.timeLeft = 120 - (78 / 90) * 120;
      this.phase = "goal";
      this.goalTimer = 999;
      this.ownerId = null;
      this.lastScorer = 0;
      this.ball.x = PITCH.right + 20; this.ball.y = PITCH.centerY - 28; this.ball.z = 22;
      const scorer = this.player(5); scorer.x = 1035; scorer.y = 500;
      this.controlledId = scorer.id;
      this.crowd = 1;
      this.setBanner("GOAL! KOTA BIRU", "2-1 · the street end erupts", 999);
      for (let i = 0; i < 150; i++) {
        this.confetti.push({ x: 130 + this.random() * 1020, y: 55 + this.random() * 330, vx: 0, vy: 18, size: 5 + this.random() * 7, hue: [48, 205, 355, 130][i % 4], life: 999, spin: this.random() * 6 });
      }
    } else if (scene === "fulltime") {
      this.score = [2, 1];
      this.timeLeft = 0;
      this.phase = "fulltime";
      this.ball.x = PITCH.centerX + 90; this.ball.y = PITCH.centerY + 55;
      this.ownerId = null;
      this.setBanner("FULL TIME", "KOTA BIRU WIN · 2-1 · Press Enter to play again", 999);
      this.crowd = 0.9;
    } else {
      this.setBanner("SENJA DERBY", "Kota Biru vs Senja Merah · Kick off when ready", 999);
      this.phase = "menu";
    }
  }
}
