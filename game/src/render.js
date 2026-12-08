// Canvas rendering: stadium crowd, marked pitch, kits, ball flight and scoreboard.
import { BALL_RADIUS, GOAL, PITCH, TEAMS, VIEW, clamp, makeRandom } from "./config.js";

const crowdRandom = makeRandom(424242);
const CROWD = Array.from({ length: 520 }, () => ({
  x: crowdRandom() * VIEW.width,
  y: 8 + crowdRandom() * 72,
  r: 3 + crowdRandom() * 5,
  hue: [205, 355, 48, 150, 275][Math.floor(crowdRandom() * 5)],
  phase: crowdRandom() * 6.28,
}));

export function drawGame(ctx, match, time) {
  drawStadium(ctx, match, time);
  drawPitch(ctx);
  drawGoal(ctx, PITCH.left, -1);
  drawGoal(ctx, PITCH.right, 1);
  drawAimGuide(ctx, match);
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, match, player, time);
  drawBall(ctx, match);
  drawConfetti(ctx, match);
  drawScoreboard(ctx, match);
  drawBanner(ctx, match);
  drawControlsHint(ctx, match);
}

function drawStadium(ctx, match, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, "#101b3d");
  sky.addColorStop(0.16, "#24365e");
  sky.addColorStop(0.18, "#0d5c2e");
  sky.addColorStop(1, "#083d20");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Floodlight glow makes the kits pop in a small screenshot.
  for (const x of [120, 640, 1160]) {
    const glow = ctx.createRadialGradient(x, 18, 8, x, 18, 330);
    glow.addColorStop(0, "rgba(255,244,190,.34)");
    glow.addColorStop(1, "rgba(255,244,190,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 340, 0, 680, 360);
  }
  for (const fan of CROWD) {
    const bounce = Math.abs(Math.sin(time * (2 + match.crowd * 5) + fan.phase)) * (2 + match.crowd * 9);
    ctx.fillStyle = `hsl(${fan.hue} 78% ${48 + (fan.phase % 18)}%)`;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - bounce, fan.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(5,10,24,.88)";
  ctx.fillRect(0, 82, VIEW.width, 16);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "900 13px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SENJA DERBY  ·  STREET FINAL  ·  KOTA BIRU vs SENJA MERAH", VIEW.width / 2, 94);
}

function drawPitch(ctx) {
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? "#178544" : "#1c9a4c";
    ctx.fillRect(PITCH.left + (PITCH.width / stripes) * i, PITCH.top, PITCH.width / stripes + 1, PITCH.height);
  }
  // Worn centre and penalty spots.
  const wear = ctx.createRadialGradient(PITCH.centerX, PITCH.centerY, 20, PITCH.centerX, PITCH.centerY, 330);
  wear.addColorStop(0, "rgba(255,255,210,.13)");
  wear.addColorStop(1, "rgba(255,255,210,0)");
  ctx.fillStyle = wear;
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  ctx.strokeStyle = "rgba(255,255,255,.94)";
  ctx.lineWidth = 4;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  ctx.beginPath();
  ctx.moveTo(PITCH.centerX, PITCH.top);
  ctx.lineTo(PITCH.centerX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.centerX, PITCH.centerY, 82, 0, Math.PI * 2);
  ctx.stroke();
  spot(ctx, PITCH.centerX, PITCH.centerY);
  for (const side of [0, 1]) {
    const dir = side === 0 ? 1 : -1;
    const edge = side === 0 ? PITCH.left : PITCH.right;
    ctx.strokeRect(side === 0 ? edge : edge - 150, PITCH.centerY - 150, 150, 300);
    ctx.strokeRect(side === 0 ? edge : edge - 62, PITCH.centerY - 82, 62, 164);
    spot(ctx, edge + dir * 104, PITCH.centerY);
    ctx.beginPath();
    ctx.arc(edge + dir * 150, PITCH.centerY, 58, dir > 0 ? -0.93 : Math.PI - 0.93, dir > 0 ? 0.93 : Math.PI + 0.93, dir < 0);
    ctx.stroke();
  }
  for (const [x, y, start] of [[PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2], [PITCH.right, PITCH.bottom, Math.PI], [PITCH.left, PITCH.bottom, -Math.PI / 2]]) {
    ctx.beginPath();
    ctx.arc(x, y, 20, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

function spot(ctx, x, y) {
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoal(ctx, edgeX, outward) {
  const x = outward < 0 ? edgeX - GOAL.depth : edgeX;
  ctx.fillStyle = "rgba(240,248,255,.20)";
  ctx.fillRect(x, PITCH.centerY - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
  ctx.strokeStyle = "rgba(255,255,255,.55)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (GOAL.depth / 4) * i, PITCH.centerY - GOAL.halfHeight);
    ctx.lineTo(x + (GOAL.depth / 4) * i, PITCH.centerY + GOAL.halfHeight);
    ctx.stroke();
  }
  for (let i = 0; i <= 6; i++) {
    const y = PITCH.centerY - GOAL.halfHeight + (GOAL.halfHeight * 2 / 6) * i;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + GOAL.depth, y); ctx.stroke();
  }
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 6;
  ctx.strokeRect(x, PITCH.centerY - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
}

function drawAimGuide(ctx, match) {
  if (match.shotCharge <= 0.02 || match.ownerId !== match.controlledId) return;
  const ball = match.ball;
  ctx.save();
  ctx.strokeStyle = "rgba(255,210,63,.9)";
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(ball.x, ball.y);
  ctx.quadraticCurveTo(ball.x + 150, ball.y - 55 - match.shotCharge * 45, PITCH.right + 8, PITCH.centerY - 20);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(0,0,0,.55)";
  ctx.fillRect(ball.x - 52, ball.y - 58, 104, 14);
  ctx.fillStyle = match.shotCharge > 0.82 ? "#ff5964" : "#ffd23f";
  ctx.fillRect(ball.x - 49, ball.y - 55, 98 * match.shotCharge, 8);
  ctx.restore();
}

function drawPlayer(ctx, match, player, time) {
  const team = TEAMS[player.team];
  const controlled = player.id === match.controlledId && player.team === 0;
  const speed = Math.hypot(player.vx, player.vy);
  const bob = Math.abs(Math.sin(player.runPhase)) * clamp(speed / 90, 0, 3.2);
  const diveOffset = player.dive * (player.y < match.ball.y ? 18 : -18);
  const x = player.x;
  const y = player.y + diveOffset * 0.25;
  ctx.save();
  ctx.translate(x, y);
  // Ground shadow and control ring.
  ctx.fillStyle = "rgba(0,0,0,.30)";
  ctx.beginPath(); ctx.ellipse(0, 24, 21, 7, 0, 0, Math.PI * 2); ctx.fill();
  if (controlled) {
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 24, 27 + Math.sin(time * 6) * 2, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(-9, -62); ctx.lineTo(9, -62); ctx.closePath(); ctx.fill();
  }
  if (match.ownerId === player.id) {
    ctx.strokeStyle = "rgba(255,255,255,.85)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 24, 23, 8, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const legSwing = Math.sin(player.runPhase) * clamp(speed / 28, 0, 11);
  ctx.lineCap = "round";
  // Legs and boots.
  ctx.strokeStyle = team.skin[player.index];
  ctx.lineWidth = 7;
  line(ctx, -6, 8, -8 + legSwing, 23 - bob);
  line(ctx, 6, 8, 8 - legSwing, 23 - bob);
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 6;
  line(ctx, -8 + legSwing, 23 - bob, -3 + legSwing, 25 - bob);
  line(ctx, 8 - legSwing, 23 - bob, 13 - legSwing, 25 - bob);
  // Shorts and striped shirt.
  ctx.fillStyle = team.shorts;
  roundRect(ctx, -13, -2, 26, 15, 5); ctx.fill();
  ctx.fillStyle = player.role === "GK" ? team.keeper : team.shirt;
  roundRect(ctx, -16, -27 - bob, 32, 29, 9); ctx.fill();
  if (player.role !== "GK") {
    ctx.fillStyle = team.shirtDark;
    ctx.fillRect(-16, -18 - bob, 32, 6);
    ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.fillRect(-3, -27 - bob, 6, 29);
  }
  // Arms swing opposite the legs; keeper arms spread on a dive.
  ctx.strokeStyle = team.skin[player.index];
  ctx.lineWidth = 6;
  if (player.dive > 0.15) {
    line(ctx, -13, -20 - bob, -31, -34 - bob);
    line(ctx, 13, -20 - bob, 31, -8 - bob);
  } else {
    line(ctx, -14, -20 - bob, -21 - legSwing * 0.55, -4 - bob);
    line(ctx, 14, -20 - bob, 21 + legSwing * 0.55, -4 - bob);
  }
  // Head, hair and shirt number.
  ctx.fillStyle = team.skin[player.index];
  ctx.beginPath(); ctx.arc(0, -38 - bob, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = player.index % 2 ? "#17120e" : "#3b2416";
  ctx.beginPath(); ctx.arc(0, -43 - bob, 11, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "900 13px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(String(player.index + 1), 0, -8 - bob);
  // Name and stamina only where they help the player read the game.
  if (controlled || match.ownerId === player.id) {
    ctx.font = "800 12px Trebuchet MS, sans-serif";
    ctx.fillStyle = "rgba(0,0,0,.55)";
    const label = `${player.name} · ${player.role}`;
    ctx.fillRect(-34, 29, 68, 17);
    ctx.fillStyle = "#fff";
    ctx.fillText(label, 0, 42);
    ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.fillRect(-25, 48, 50, 6);
    ctx.fillStyle = player.stamina > 0.35 ? "#35e065" : "#ff5964";
    ctx.fillRect(-24, 49, 48 * player.stamina, 4);
  }
  ctx.restore();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBall(ctx, match) {
  const ball = match.ball;
  const lift = clamp(ball.z, 0, 70);
  ctx.fillStyle = "rgba(0,0,0,.34)";
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 12, BALL_RADIUS + lift * 0.08, 5, 0, 0, Math.PI * 2); ctx.fill();
  const y = ball.y - lift;
  const radius = BALL_RADIUS + lift * 0.045;
  const gradient = ctx.createRadialGradient(ball.x - 4, y - 5, 2, ball.x, y, radius + 3);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(1, "#cbd5e1");
  ctx.fillStyle = gradient;
  ctx.beginPath(); ctx.arc(ball.x, y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#111827"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = "#111827";
  for (let i = 0; i < 5; i++) {
    const angle = ball.x * 0.035 + i * (Math.PI * 2 / 5);
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(angle) * radius * 0.55, y + Math.sin(angle) * radius * 0.55, radius * 0.20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(ball.x, y, radius * 0.24, 0, Math.PI * 2); ctx.fill();
}

function drawConfetti(ctx, match) {
  for (const piece of match.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.spin);
    ctx.fillStyle = `hsl(${piece.hue} 88% 58%)`;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
}

function drawScoreboard(ctx, match) {
  const x = 338, y = 18, w = 604, h = 58;
  ctx.save();
  ctx.fillStyle = "rgba(4,12,26,.92)";
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,210,63,.9)"; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#67b7ff";
  ctx.font = "900 24px Trebuchet MS, sans-serif";
  ctx.fillText(TEAMS[0].name, x + 132, y + 38);
  ctx.fillStyle = "#ff7b86";
  ctx.fillText(TEAMS[1].name, x + w - 132, y + 38);
  ctx.fillStyle = "#fff";
  ctx.font = "900 34px Trebuchet MS, sans-serif";
  ctx.fillText(`${match.score[0]} - ${match.score[1]}`, VIEW.width / 2, y + 50);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "900 17px ui-monospace, monospace";
  ctx.fillText(match.displayClock(), VIEW.width / 2, y + 19);
  // Team stamina averages make the stamina system visible in screenshots.
  for (const team of [0, 1]) {
    const avg = match.players.filter((p) => p.team === team).reduce((sum, p) => sum + p.stamina, 0) / 6;
    const barX = team === 0 ? x + 42 : x + w - 222;
    ctx.fillStyle = "rgba(255,255,255,.22)";
    ctx.fillRect(barX, y + h - 10, 180, 5);
    ctx.fillStyle = avg > 0.35 ? "#35e065" : "#ff5964";
    ctx.fillRect(barX, y + h - 10, 180 * avg, 5);
  }
  ctx.restore();
}

function drawBanner(ctx, match) {
  if (match.bannerTimer <= 0 && match.phase === "play") return;
  const big = match.phase === "goal" || match.phase === "fulltime" || match.phase === "menu";
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = big ? "rgba(3,10,22,.58)" : "rgba(3,10,22,.42)";
  const y = big ? 286 : 132;
  roundRect(ctx, 250, y - 58, 780, big ? 132 : 82, 22); ctx.fill();
  ctx.fillStyle = "#ffd23f";
  ctx.font = `900 ${big ? 58 : 36}px Trebuchet MS, sans-serif`;
  ctx.fillText(match.banner, VIEW.width / 2, y + (big ? 8 : 0));
  ctx.fillStyle = "#fff";
  ctx.font = `800 ${big ? 23 : 18}px Trebuchet MS, sans-serif`;
  ctx.fillText(match.bannerSub, VIEW.width / 2, y + (big ? 48 : 30));
  if (match.phase === "fulltime") {
    ctx.font = "800 19px Trebuchet MS, sans-serif";
    ctx.fillText(`Shots ${match.stats.shots[0]}-${match.stats.shots[1]} · Passes ${match.stats.passes[0]}-${match.stats.passes[1]} · Tackles won ${match.stats.tackles[0]}-${match.stats.tackles[1]}`, VIEW.width / 2, y + 82);
  }
  ctx.restore();
}

function drawControlsHint(ctx, match) {
  ctx.save();
  ctx.fillStyle = "rgba(3,10,22,.78)";
  roundRect(ctx, 76, 664, 1128, 42, 14); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "800 19px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  const owner = match.owner();
  const state = match.phase === "fulltime" ? "FULL TIME — Enter for a rematch" : owner ? `${owner.name} (${TEAMS[owner.team].short}) has the ball` : "Loose ball — first to it wins possession";
  ctx.fillText(`${state}   ·   Space pass/tackle   ·   Hold mouse shoot   ·   Shift sprint   ·   Q press   ·   E switch`, VIEW.width / 2, 692);
  ctx.restore();
}
