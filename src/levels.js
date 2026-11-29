// 12 Handcrafted Static Levels across 5 Distinct Biomes for KESTREL // 320
// Includes clustered Scramble rocket batteries and aggressive turret defense nests.
// Biomes: 'flora', 'cavern', 'debris', 'base', 'bedroom'

const HUD_H = 18;
const NO_FLOOR = 240;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function k(x, floorY, ceilY = HUD_H, feature = 'plate', mode = 'step') {
  return { x, floorY, ceilY, feature, mode };
}

// Helper to spawn a tightly clustered Scramble rocket battery
function rockets(startX, count, spacing = 14) {
  return Array.from({ length: count }, (_, i) => ({
    x: startX + i * spacing,
    kind: 'rocket',
  }));
}

export const LEVELS = [
  // =========================================================================
  // LEVEL 01 [FLORA]: XENOS GARDEN
  // =========================================================================
  {
    num: 1,
    name: 'XENOS GARDEN',
    biome: 'flora',
    style: 'flora',
    musicSector: 0,
    length: 1480,
    keyframes: [
      k(0, 174, HUD_H, 'flora_moss', 'ramp'),
      k(240, 172, HUD_H, 'flora_pods', 'ramp'),
      k(420, 152, HUD_H, 'flora_fern', 'ramp'),
      k(580, 168, HUD_H, 'flora_moss', 'ramp'),
      k(760, 144, HUD_H, 'flora_pods', 'ramp'),
      k(960, 172, HUD_H, 'flora_fern', 'ramp'),
      k(1160, 154, HUD_H, 'flora_moss', 'ramp'),
      k(1360, 174, HUD_H, 'flora_pods', 'ramp'),
    ],
    spawns: [
      { x: 250, kind: 'fuel' },
      ...rockets(340, 3, 14),
      { x: 430, kind: 'bomb_crate' },
      { x: 495, y: 82, kind: 'drone', vx: -20, amp: 14 },
      { x: 545, y: 102, kind: 'drone', vx: -20, amp: 14 },
      { x: 615, kind: 'turret', cooldown: 1.5 },
      { x: 670, kind: 'fuel' },
      ...rockets(710, 3, 13),
      { x: 795, y: 76, kind: 'pwr_double' },
      { x: 840, kind: 'turret', cooldown: 1.4 },
      ...rockets(895, 3, 14),
      { x: 985, y: 68, kind: 'drone', vx: -22, amp: 16 },
      { x: 1040, y: 98, kind: 'drone', vx: -22, amp: 16 },
      { x: 1110, kind: 'bomb_crate' },
      { x: 1185, kind: 'fuel' },
      { x: 1245, kind: 'turret', cooldown: 1.4 },
      ...rockets(1290, 4, 13),
    ],
  },

  // =========================================================================
  // LEVEL 02 [FLORA]: SPORE CANOPY
  // =========================================================================
  {
    num: 2,
    name: 'SPORE CANOPY',
    biome: 'flora',
    style: 'flora',
    musicSector: 0,
    length: 1560,
    keyframes: [
      k(0, 174, HUD_H, 'flora_fern', 'ramp'),
      k(220, 162, 42, 'flora_pods', 'ramp'),
      k(380, 178, HUD_H, 'flora_moss', 'ramp'),
      k(560, 148, 38, 'flora_fern', 'ramp'),
      k(740, 176, HUD_H, 'flora_pods', 'ramp'),
      k(920, 152, 44, 'flora_moss', 'ramp'),
      k(1120, 176, HUD_H, 'flora_fern', 'ramp'),
      k(1340, 158, HUD_H, 'flora_pods', 'ramp'),
    ],
    spawns: [
      { x: 245, kind: 'fuel' },
      ...rockets(295, 3, 14),
      { x: 375, kind: 'turret', cooldown: 1.4 },
      { x: 425, kind: 'bomb_crate' },
      { x: 475, y: 84, kind: 'drone', vx: -22, amp: 15 },
      { x: 585, kind: 'turret', cooldown: 1.35 },
      { x: 655, kind: 'fuel' },
      { x: 740, y: 82, kind: 'pwr_triple' },
      { x: 800, y: 70, kind: 'interceptor', vx: -44, vy: 5 },
      ...rockets(855, 4, 13),
      { x: 955, kind: 'turret', ceiling: true, cooldown: 1.35 },
      { x: 1035, kind: 'fuel' },
      { x: 1090, y: 88, kind: 'pwr_life' },
      { x: 1110, y: 94, kind: 'drone', vx: -22, amp: 16 },
      { x: 1175, kind: 'bomb_crate' },
      ...rockets(1245, 4, 13),
      { x: 1345, kind: 'turret', cooldown: 1.3 },
      { x: 1405, y: 82, kind: 'interceptor', vx: -46, vy: -5 },
    ],
  },

  // =========================================================================
  // LEVEL 03 [CAVERN]: BASALT GORGE
  // =========================================================================
  {
    num: 3,
    name: 'BASALT GORGE',
    biome: 'cavern',
    style: 'rock',
    musicSector: 1,
    length: 1600,
    keyframes: [
      k(0, 174, HUD_H, 'rock_crag', 'ramp'),
      k(200, 146, HUD_H, 'rock_crystal', 'ramp'),
      k(360, 176, HUD_H, 'rock_strata', 'ramp'),
      k(540, 138, HUD_H, 'rock_crag', 'ramp'),
      k(700, 178, HUD_H, 'rock_crystal', 'ramp'),
      k(900, 148, HUD_H, 'rock_strata', 'ramp'),
      k(1100, 176, HUD_H, 'rock_crag', 'ramp'),
      k(1300, 142, HUD_H, 'rock_crystal', 'ramp'),
      k(1460, 174, HUD_H, 'rock_strata', 'ramp'),
    ],
    spawns: [
      { x: 235, kind: 'fuel' },
      ...rockets(285, 4, 13),
      { x: 395, y: 92, kind: 'interceptor', vx: -44, vy: 0 },
      { x: 455, kind: 'bomb_crate' },
      { x: 550, kind: 'turret', cooldown: 1.35 },
      { x: 635, y: 82, kind: 'pwr_double' },
      { x: 735, kind: 'fuel' },
      ...rockets(785, 4, 13),
      { x: 915, kind: 'turret', cooldown: 1.3 },
      { x: 1015, y: 84, kind: 'ufo', vx: -18, amp: 16, cooldown: 1.4 },
      { x: 1135, kind: 'fuel' },
      ...rockets(1195, 4, 13),
      { x: 1295, kind: 'turret', cooldown: 1.3 },
      { x: 1345, kind: 'bomb_crate' },
      { x: 1410, y: 96, kind: 'drone', vx: -24, amp: 16 },
    ],
  },

  // =========================================================================
  // LEVEL 04 [CAVERN]: CRYSTAL CAVERNS
  // =========================================================================
  {
    num: 4,
    name: 'CRYSTAL CAVERNS',
    biome: 'cavern',
    style: 'rock',
    musicSector: 2,
    length: 1680,
    keyframes: [
      k(0, 174, HUD_H, 'rock_strata', 'ramp'),
      k(180, 168, 44, 'rock_crystal', 'ramp'),
      k(360, 144, 54, 'rock_crag', 'ramp'),
      k(560, 178, 82, 'rock_crystal', 'ramp'),
      k(760, 142, 46, 'rock_strata', 'ramp'),
      k(980, 174, 78, 'rock_crag', 'ramp'),
      k(1180, 148, 48, 'rock_crystal', 'ramp'),
      k(1400, 174, 38, 'rock_strata', 'ramp'),
      k(1580, 174, HUD_H, 'rock_crag', 'step'),
    ],
    spawns: [
      { x: 240, kind: 'fuel' },
      { x: 315, kind: 'turret', ceiling: true, cooldown: 1.3 },
      ...rockets(395, 4, 13),
      { x: 465, kind: 'falling_block', triggerDist: 104 },
      { x: 495, y: 98, kind: 'pwr_laser' },
      { x: 595, kind: 'fuel' },
      { x: 655, y: 124, kind: 'drone', vx: -20, amp: 12 },
      { x: 735, kind: 'turret', cooldown: 1.3 },
      { x: 790, kind: 'gate', period: 3.1, phase: 0.2, gap: 50 },
      { x: 835, kind: 'bomb_crate' },
      { x: 915, kind: 'turret', ceiling: true, cooldown: 1.25 },
      ...rockets(995, 4, 13),
      { x: 1145, kind: 'turret', cooldown: 1.25 },
      { x: 1235, y: 96, kind: 'drone', vx: -22, amp: 14 },
      { x: 1280, kind: 'falling_block', triggerDist: 104 },
      { x: 1335, kind: 'turret', cooldown: 1.25 },
      { x: 1445, kind: 'fuel' },
    ],
  },

  // =========================================================================
  // LEVEL 05 [DEBRIS]: GRAVEYARD DRIFT
  // =========================================================================
  {
    num: 5,
    name: 'GRAVEYARD DRIFT',
    biome: 'debris',
    style: 'debris',
    musicSector: 1,
    length: 1680,
    keyframes: [
      k(0, NO_FLOOR, HUD_H, 'debris', 'step'),
      k(1680, NO_FLOOR, HUD_H, 'debris', 'step'),
    ],
    spawns: [
      { x: 240, y: 62, kind: 'debris', variant: 'asteroid', w: 18, h: 18, hp: 5, vx: -12 },
      { x: 280, y: 138, kind: 'debris', variant: 'plate', w: 22, h: 12, hp: 5, vx: -10 },
      { x: 340, y: 98, kind: 'fuel_float' },
      { x: 410, y: 52, kind: 'debris', variant: 'girder', w: 14, h: 26, hp: 6, vx: -14 },
      { x: 430, y: 150, kind: 'debris', variant: 'asteroid', w: 20, h: 20, hp: 6, vx: -12 },
      { x: 480, y: 98, kind: 'pwr_laser' },
      { x: 515, kind: 'laser_barrier', period: 2.8, phase: 0.0 },
      { x: 550, y: 74, kind: 'debris', variant: 'plate', w: 24, h: 14, hp: 6, vx: -13 },
      { x: 585, y: 124, kind: 'debris', variant: 'asteroid', w: 18, h: 18, hp: 5, vx: -11 },
      { x: 635, y: 46, kind: 'mine' },
      { x: 660, y: 92, kind: 'mine' },
      { x: 685, y: 164, kind: 'mine' },
      { x: 740, y: 102, kind: 'pod', payload: 'bomb' },
      { x: 810, y: 58, kind: 'debris', variant: 'asteroid', w: 20, h: 18, hp: 6, vx: -14 },
      { x: 830, y: 112, kind: 'debris', variant: 'girder', w: 16, h: 24, hp: 6, vx: -12 },
      { x: 860, y: 162, kind: 'debris', variant: 'plate', w: 22, h: 14, hp: 5, vx: -12 },
      { x: 900, kind: 'falling_block', variant: 'steel', triggerDist: 104 },
      { x: 940, y: 84, kind: 'fuel_float' },
      { x: 985, y: 136, kind: 'ufo', vx: -18, amp: 16, cooldown: 1.3 },
      { x: 1010, y: 94, kind: 'pwr_life' },
      { x: 1020, y: 66, kind: 'ufo', vx: -18, amp: 16, cooldown: 1.4 },
      { x: 1065, y: 72, kind: 'debris', variant: 'plate', w: 24, h: 14, hp: 6, vx: -13 },
      { x: 1120, y: 144, kind: 'debris', variant: 'asteroid', w: 22, h: 20, hp: 7, vx: -12 },
      { x: 1150, kind: 'laser_barrier', period: 2.7, phase: 1.1 },
      { x: 1180, y: 96, kind: 'pwr_megabomb' },
      { x: 1260, y: 56, kind: 'debris', variant: 'girder', w: 14, h: 26, hp: 6, vx: -14 },
      { x: 1290, y: 110, kind: 'mine' },
      { x: 1320, y: 158, kind: 'debris', variant: 'plate', w: 22, h: 14, hp: 6, vx: -12 },
      { x: 1390, y: 86, kind: 'fuel_float' },
      { x: 1425, kind: 'falling_block', variant: 'steel', triggerDist: 102 },
      { x: 1455, y: 118, kind: 'interceptor', vx: -48, vy: 5 },
      { x: 1495, y: 78, kind: 'interceptor', vx: -48, vy: -5 },
      { x: 1530, y: 94, kind: 'debris', variant: 'asteroid', w: 18, h: 18, hp: 5, vx: -13 },
    ],
  },

  // =========================================================================
  // LEVEL 06 [BASE]: ORBITAL DOCKYARD
  // =========================================================================
  {
    num: 6,
    name: 'ORBITAL DOCKYARD',
    biome: 'base',
    style: 'steel',
    musicSector: 0,
    length: 1640,
    keyframes: [
      k(0, 174, HUD_H, 'pipe'),
      k(220, 154, HUD_H, 'girder'),
      k(400, 176, HUD_H, 'filter'),
      k(580, 146, HUD_H, 'pipe'),
      k(760, 176, HUD_H, 'plate'),
      k(940, 152, HUD_H, 'girder'),
      k(1140, 174, HUD_H, 'filter'),
      k(1340, 150, HUD_H, 'pipe'),
      k(1500, 174, HUD_H, 'plate'),
    ],
    spawns: [
      { x: 245, kind: 'fuel' },
      ...rockets(295, 4, 13),
      { x: 425, kind: 'bomb_crate' },
      { x: 485, y: 82, kind: 'ufo', vx: -20, amp: 16, cooldown: 1.3 },
      { x: 545, kind: 'gate', period: 2.9, phase: 0.0, gap: 50 },
      { x: 605, kind: 'turret', cooldown: 1.25 },
      { x: 675, y: 84, kind: 'pwr_triple' },
      { x: 725, kind: 'laser_barrier', period: 2.7, phase: 0.8 },
      { x: 785, kind: 'fuel' },
      ...rockets(835, 5, 13),
      { x: 965, kind: 'turret', cooldown: 1.2 },
      { x: 1045, y: 92, kind: 'interceptor', vx: -46, vy: 0 },
      { x: 1105, kind: 'gate', period: 2.8, phase: 1.4, gap: 48 },
      { x: 1165, kind: 'fuel' },
      { x: 1235, kind: 'bomb_crate' },
      { x: 1290, kind: 'falling_block', triggerDist: 104 },
      ...rockets(1345, 4, 13),
      { x: 1415, kind: 'turret', cooldown: 1.2 },
      { x: 1455, y: 76, kind: 'ufo', vx: -20, amp: 16, cooldown: 1.25 },
    ],
  },

  // =========================================================================
  // LEVEL 07 [BASE]: REFINERY SHAFTS
  // =========================================================================
  {
    num: 7,
    name: 'REFINERY SHAFTS',
    biome: 'base',
    style: 'steel',
    musicSector: 2,
    length: 1740,
    keyframes: [
      k(0, 174, HUD_H, 'plate'),
      k(180, 166, 46, 'girder'),
      k(340, 136, 46, 'pipe'),
      k(500, 180, 90, 'filter'),
      k(720, 180, 90, 'pipe'),
      k(860, 144, 52, 'girder'),
      k(1060, 144, 52, 'filter'),
      k(1200, 176, 84, 'pipe'),
      k(1400, 152, 46, 'girder'),
      k(1580, 174, HUD_H, 'plate'),
    ],
    spawns: [
      { x: 240, kind: 'fuel' },
      { x: 310, kind: 'laser_barrier', period: 2.6, phase: 0.2 },
      { x: 365, kind: 'bomb_crate' },
      { x: 425, kind: 'turret', ceiling: true, cooldown: 1.25 },
      { x: 475, kind: 'falling_block', triggerDist: 102 },
      { x: 540, y: 124, kind: 'pwr_double' },
      { x: 605, kind: 'fuel' },
      { x: 665, kind: 'turret', cooldown: 1.2 },
      { x: 745, kind: 'turret', ceiling: true, cooldown: 1.25 },
      { x: 785, y: 134, kind: 'mine' },
      { x: 825, kind: 'gate', period: 2.7, phase: 0.0, gap: 46 },
      ...rockets(895, 4, 13),
      { x: 1030, kind: 'turret', ceiling: true, cooldown: 1.2 },
      { x: 1105, kind: 'gate', period: 2.7, phase: 1.35, gap: 46 },
      { x: 1165, kind: 'laser_barrier', period: 2.5, phase: 0.6 },
      { x: 1245, kind: 'bomb_crate' },
      { x: 1315, y: 128, kind: 'drone', vx: -20, amp: 12 },
      { x: 1365, kind: 'falling_block', triggerDist: 102 },
      { x: 1425, kind: 'fuel' },
      { x: 1495, kind: 'turret', cooldown: 1.2 },
    ],
  },

  // =========================================================================
  // LEVEL 08 [BASE]: REACTOR GUARDHOUSE (Mini-Boss)
  // =========================================================================
  {
    num: 8,
    name: 'REACTOR GUARDHOUSE',
    biome: 'base',
    style: 'steel',
    musicSector: 3,
    length: 1840,
    keyframes: [
      k(0, 174, HUD_H, 'plate'),
      k(220, 160, 36, 'girder'),
      k(420, 176, 44, 'pipe'),
      k(640, 150, 38, 'filter'),
      k(860, 172, 46, 'pipe'),
      k(1080, 156, 40, 'girder'),
      k(1280, 174, 34, 'steel'),
    ],
    spawns: [
      { x: 245, kind: 'fuel' },
      { x: 305, kind: 'turret', cooldown: 1.2 },
      { x: 375, y: 92, kind: 'pwr_laser' },
      ...rockets(445, 4, 13),
      { x: 520, kind: 'turret', ceiling: true, cooldown: 1.2 },
      { x: 585, kind: 'bomb_crate' },
      { x: 635, kind: 'gate', period: 2.6, phase: 0.3, gap: 46 },
      { x: 685, kind: 'fuel' },
      { x: 755, y: 96, kind: 'ufo', vx: -20, amp: 16, cooldown: 1.2 },
      { x: 815, kind: 'laser_barrier', period: 2.5, phase: 0.9 },
      ...rockets(875, 5, 13),
      { x: 960, kind: 'turret', cooldown: 1.15 },
      { x: 1030, y: 88, kind: 'pwr_megabomb' },
      { x: 1070, kind: 'falling_block', triggerDist: 102 },
      { x: 1115, kind: 'fuel' },
      { x: 1175, y: 104, kind: 'interceptor', vx: -48, vy: 0 },
      { x: 1245, kind: 'gate', period: 2.5, phase: 0.0, gap: 46 },
      { x: 1320, kind: 'laser_barrier', period: 2.4, phase: 1.2 },
      { x: 1390, y: 100, kind: 'pwr_life' },
      { x: 1700, y: 104, kind: 'boss', hp: 20, name: 'GATE CORE' },
    ],
  },

  // =========================================================================
  // LEVEL 09 [BEDROOM]: MIDNIGHT BEDROOM (LEGO Bricks)
  // =========================================================================
  {
    num: 9,
    name: 'MIDNIGHT BEDROOM',
    biome: 'bedroom',
    style: 'bedroom',
    musicSector: 2,
    length: 1760,
    keyframes: [
      k(0, 176, HUD_H, 'bed_carpet'),
      k(220, 154, HUD_H, 'bed_books'),
      k(380, 176, HUD_H, 'bed_carpet'),
      k(520, 142, 42, 'bed_blocks'),
      k(680, 176, HUD_H, 'bed_carpet'),
      k(860, 150, HUD_H, 'bed_books'),
      k(1040, 176, 48, 'bed_blocks'),
      k(1200, 138, HUD_H, 'bed_blocks'),
      k(1380, 176, HUD_H, 'bed_books'),
      k(1560, 176, HUD_H, 'bed_carpet'),
    ],
    spawns: [
      { x: 245, kind: 'fuel' },
      { x: 315, kind: 'bomb_crate' },
      { x: 415, y: 88, kind: 'drone', vx: -22, amp: 15 },
      { x: 485, kind: 'falling_block', triggerDist: 102 },
      { x: 555, kind: 'turret', cooldown: 1.2 },
      { x: 635, y: 92, kind: 'pwr_triple' },
      { x: 685, kind: 'gate', period: 2.8, phase: 0.4, gap: 48 },
      { x: 735, kind: 'fuel' },
      { x: 805, y: 74, kind: 'mine' },
      ...rockets(885, 4, 13),
      { x: 970, y: 84, kind: 'ufo', vx: -20, amp: 15, cooldown: 1.2 },
      { x: 1025, kind: 'falling_block', triggerDist: 102 },
      { x: 1080, kind: 'turret', ceiling: true, cooldown: 1.2 },
      { x: 1155, kind: 'fuel' },
      { x: 1235, kind: 'bomb_crate' },
      { x: 1315, y: 84, kind: 'interceptor', vx: -48, vy: 4 },
      ...rockets(1405, 4, 13),
      { x: 1495, y: 90, kind: 'drone', vx: -22, amp: 15 },
      { x: 1555, kind: 'gate', period: 2.7, phase: 1.0, gap: 46 },
    ],
  },

  // =========================================================================
  // LEVEL 10 [BEDROOM]: TOYBOX GAUNTLET (LEGO Bricks)
  // =========================================================================
  {
    num: 10,
    name: 'TOYBOX GAUNTLET',
    biome: 'bedroom',
    style: 'bedroom',
    musicSector: 1,
    length: 1860,
    keyframes: [
      k(0, 176, HUD_H, 'bed_carpet'),
      k(200, 148, 46, 'bed_blocks'),
      k(380, 176, 56, 'bed_books'),
      k(560, 134, 44, 'bed_blocks'),
      k(740, 176, 76, 'bed_carpet'),
      k(940, 146, 50, 'bed_books'),
      k(1140, 176, 60, 'bed_blocks'),
      k(1340, 140, 44, 'bed_books'),
      k(1540, 176, 48, 'bed_blocks'),
      k(1720, 176, HUD_H, 'bed_carpet'),
    ],
    spawns: [
      { x: 245, kind: 'fuel' },
      { x: 325, kind: 'turret', ceiling: true, cooldown: 1.15 },
      { x: 375, kind: 'laser_barrier', period: 2.5, phase: 0.0 },
      { x: 425, y: 98, kind: 'pod', payload: 'bomb' },
      ...rockets(485, 4, 13),
      { x: 595, y: 90, kind: 'pwr_laser' },
      { x: 675, kind: 'fuel' },
      { x: 725, kind: 'gate', period: 2.6, phase: 0.8, gap: 46 },
      { x: 775, kind: 'turret', cooldown: 1.15 },
      { x: 855, y: 122, kind: 'mine' },
      { x: 915, kind: 'falling_block', triggerDist: 100 },
      { x: 975, kind: 'bomb_crate' },
      { x: 1055, y: 94, kind: 'ufo', vx: -22, amp: 15, cooldown: 1.15 },
      { x: 1115, kind: 'laser_barrier', period: 2.4, phase: 1.2 },
      { x: 1190, y: 98, kind: 'pwr_life' },
      { x: 1255, y: 108, kind: 'interceptor', vx: -50, vy: -5 },
      { x: 1315, kind: 'falling_block', triggerDist: 100 },
      { x: 1375, kind: 'turret', ceiling: true, cooldown: 1.15 },
      { x: 1455, y: 92, kind: 'pwr_megabomb' },
      { x: 1515, kind: 'gate', period: 2.5, phase: 0.2, gap: 46 },
      { x: 1575, kind: 'fuel' },
      ...rockets(1635, 5, 13),
    ],
  },

  // =========================================================================
  // LEVEL 11 [BASE]: CITADEL TRENCH
  // =========================================================================
  {
    num: 11,
    name: 'CITADEL TRENCH',
    biome: 'base',
    style: 'steel',
    musicSector: 3,
    length: 1940,
    keyframes: [
      k(0, 174, HUD_H, 'pipe'),
      k(220, 156, 36, 'girder'),
      k(420, 178, 44, 'filter'),
      k(620, 148, 38, 'pipe'),
      k(820, 176, 48, 'girder'),
      k(1040, 144, 38, 'steel'),
      k(1260, 176, 46, 'filter'),
      k(1480, 152, 36, 'pipe'),
      k(1700, 174, HUD_H, 'steel'),
    ],
    spawns: [
      { x: 245, kind: 'fuel' },
      ...rockets(285, 4, 13),
      { x: 355, kind: 'turret', cooldown: 1.1 },
      { x: 405, kind: 'gate', period: 2.5, phase: 0.0, gap: 45 },
      { x: 455, y: 96, kind: 'pwr_triple' },
      { x: 515, kind: 'turret', ceiling: true, cooldown: 1.1 },
      { x: 595, y: 84, kind: 'ufo', vx: -22, amp: 16, cooldown: 1.1 },
      { x: 635, kind: 'laser_barrier', period: 2.4, phase: 0.7 },
      { x: 675, kind: 'fuel' },
      ...rockets(735, 5, 13),
      { x: 820, kind: 'falling_block', triggerDist: 100 },
      { x: 855, kind: 'bomb_crate' },
      { x: 915, y: 102, kind: 'interceptor', vx: -50, vy: 4 },
      { x: 975, y: 82, kind: 'pwr_megabomb' },
      { x: 1025, kind: 'gate', period: 2.4, phase: 1.2, gap: 45 },
      { x: 1075, kind: 'turret', cooldown: 1.05 },
      ...rockets(1125, 4, 13),
      { x: 1205, y: 92, kind: 'ufo', vx: -22, amp: 16, cooldown: 1.1 },
      { x: 1255, kind: 'laser_barrier', period: 2.3, phase: 0.5 },
      { x: 1305, kind: 'fuel' },
      { x: 1375, kind: 'turret', ceiling: true, cooldown: 1.05 },
      { x: 1410, kind: 'falling_block', triggerDist: 100 },
      { x: 1445, y: 104, kind: 'pwr_laser' },
      ...rockets(1515, 5, 13),
      { x: 1595, kind: 'turret', cooldown: 1.05 },
      { x: 1665, kind: 'bomb_crate' },
      { x: 1705, kind: 'gate', period: 2.35, phase: 0.3, gap: 45 },
      { x: 1745, y: 94, kind: 'interceptor', vx: -52, vy: -5 },
    ],
  },

  // =========================================================================
  // LEVEL 12 [BASE]: MONOLITH PRIME (Final Boss)
  // =========================================================================
  {
    num: 12,
    name: 'MONOLITH PRIME',
    biome: 'base',
    style: 'steel',
    musicSector: 3,
    length: 2040,
    keyframes: [
      k(0, 174, HUD_H, 'steel'),
      k(220, 158, 36, 'pipe'),
      k(440, 144, 42, 'girder'),
      k(660, 176, 52, 'filter'),
      k(880, 152, 40, 'pipe'),
      k(1100, 174, 44, 'girder'),
      k(1320, 174, 34, 'steel'),
    ],
    spawns: [
      { x: 240, kind: 'fuel' },
      { x: 305, kind: 'turret', cooldown: 1.05 },
      { x: 365, y: 92, kind: 'pwr_triple' },
      ...rockets(445, 5, 13),
      { x: 535, kind: 'turret', ceiling: true, cooldown: 1.05 },
      { x: 605, kind: 'bomb_crate' },
      { x: 645, kind: 'gate', period: 2.4, phase: 0.0, gap: 45 },
      { x: 695, kind: 'fuel' },
      { x: 765, y: 104, kind: 'ufo', vx: -22, amp: 14, cooldown: 1.05 },
      { x: 800, kind: 'laser_barrier', period: 2.3, phase: 0.8 },
      { x: 835, y: 88, kind: 'pwr_laser' },
      ...rockets(905, 5, 13),
      { x: 985, kind: 'turret', cooldown: 1.0 },
      { x: 1045, y: 96, kind: 'pwr_megabomb' },
      { x: 1090, kind: 'falling_block', triggerDist: 98 },
      { x: 1195, kind: 'bomb_crate' },
      { x: 1330, kind: 'gate', period: 2.35, phase: 0.0, gap: 44 },
      { x: 1415, kind: 'laser_barrier', period: 2.3, phase: 1.1 },
      { x: 1500, kind: 'falling_block', triggerDist: 98 },
      { x: 1565, kind: 'fuel' },
      { x: 1900, y: 104, kind: 'boss', hp: 36, name: 'MONOLITH PRIME' },
    ],
  },
];

export function sampleLevelTerrain(level, localX) {
  const kfs = level.keyframes;
  if (localX <= kfs[0].x) return kfs[0];
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (localX >= a.x && localX <= b.x) {
      if (a.mode === 'ramp') {
        const t = (localX - a.x) / Math.max(1, b.x - a.x);
        return {
          floorY: Math.round(lerp(a.floorY, b.floorY, t)),
          ceilY: Math.round(lerp(a.ceilY, b.ceilY, t)),
          feature: a.feature,
        };
      }
      return a;
    }
  }
  return kfs[kfs.length - 1];
}
