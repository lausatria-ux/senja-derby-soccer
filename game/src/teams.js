// Player creation and formation anchors for both six-a-side teams.
import { FORMATION, NAMES, PITCH, TEAMS } from "./config.js";

export function anchorFor(player, ball) {
  const shift = (ball.x - PITCH.centerX) / PITCH.width;
  const teamShift = player.team === 0 ? shift * 0.16 : shift * 0.16;
  const fractionX = player.team === 0 ? player.homeX + teamShift : 1 - player.homeX + teamShift;
  const squeezeY = 0.5 + (player.homeY - 0.5) * 0.92 + ((ball.y - PITCH.centerY) / PITCH.height) * 0.08;
  return {
    x: PITCH.left + Math.max(0.03, Math.min(0.97, fractionX)) * PITCH.width,
    y: PITCH.top + Math.max(0.06, Math.min(0.94, squeezeY)) * PITCH.height,
  };
}

export function createPlayers() {
  const players = [];
  for (const team of TEAMS) {
    FORMATION.forEach((slot, index) => {
      const player = {
        id: team.id * 10 + index,
        team: team.id,
        index,
        role: slot.role,
        name: NAMES[team.id][index],
        homeX: slot.x,
        homeY: slot.y,
        pace: slot.pace,
        x: 0, y: 0, vx: 0, vy: 0,
        facing: team.attackDir,
        stamina: 1,
        kickCooldown: 0,
        tackleCooldown: 0,
        dive: 0,
        runPhase: index * 1.7 + team.id,
      };
      const anchor = anchorFor(player, { x: PITCH.centerX, y: PITCH.centerY });
      player.x = anchor.x;
      player.y = anchor.y;
      players.push(player);
    });
  }
  return players;
}

export function resetFormation(players, kickoffTeam) {
  for (const player of players) {
    const anchor = anchorFor(player, { x: PITCH.centerX, y: PITCH.centerY });
    player.x = anchor.x;
    player.y = anchor.y;
    player.vx = 0;
    player.vy = 0;
    player.dive = 0;
    player.kickCooldown = 0.25;
  }
  const striker = players.find((p) => p.team === kickoffTeam && p.index === 3);
  striker.x = PITCH.centerX - TEAMS[kickoffTeam].attackDir * 24;
  striker.y = PITCH.centerY;
  return striker;
}
