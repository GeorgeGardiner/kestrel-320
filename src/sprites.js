// Hand-crafted monochrome pixel-art sprite matrices for 320x200 VGA look.
// Legend:
//   '.' = transparent
//   '0' = #050505 (deep black outline)
//   '1' = #3c3c40 (dark metal/shadow)
//   '2' = #7c7c84 (mid tone)
//   '3' = #c8c8d0 (bright silver)
//   '4' = #ffffff (pure phosphor white)

export const PALETTE = {
  '0': '#050506',
  '1': '#3d3d42',
  '2': '#82828a',
  '3': '#cbcbd2',
  '4': '#ffffff',
};

// Player ship KESTREL (18x10) - sleek Scramble-inspired delta fighter
export const SPRITE_SHIP_LEVEL = [
  '....000...........',
  '...04320..........',
  '..043210000.......',
  '.0321144432000....',
  '0213444444443200..',
  '02134444444444440.',
  '.032112223321000..',
  '..00001100000.....',
  '......00..........',
];

export const SPRITE_SHIP_CLIMB = [
  '......000.........',
  '.....04320........',
  '...004321000......',
  '..032144443200....',
  '.021344444444400..',
  '02122334444444440.',
  '.001122223320000..',
  '...000110000......',
  '......00..........',
];

export const SPRITE_SHIP_DIVE = [
  '..000.............',
  '.0432000..........',
  '.03211220000......',
  '02134444321000....',
  '.021344444444300..',
  '..002233444444440.',
  '....0001122332000.',
  '.......0000000....',
];

// Ground Fuel Tank (10x12) - classic Scramble silo with 'F' stripe
export const SPRITE_FUEL = [
  '..000000..',
  '.03444320.',
  '0341111210',
  '0341441210',
  '0341411210',
  '0341441210',
  '0341411210',
  '0341111210',
  '0332222210',
  '0221111110',
  '.01111110.',
  '0000000000',
];

// Bomb Supply Crate (10x10) - with blinking beacon core
export const SPRITE_BOMB_CRATE = [
  '..000000..',
  '.04444430.',
  '0411001130',
  '0314444120',
  '0314044120',
  '0314444120',
  '0311001120',
  '0222222210',
  '.01111110.',
  '0000000000',
];

// Ground Rocket (8x12)
export const SPRITE_ROCKET = [
  '...00...',
  '..0430..',
  '..0430..',
  '.034320.',
  '.034320.',
  '.023210.',
  '.023210.',
  '04211240',
  '03211230',
  '02100120',
  '.00..00.',
];

// Ground Radar / AA Turret (12x9)
export const SPRITE_TURRET = [
  '....0000....',
  '..00444300..',
  '.0433222110.',
  '.0321441210.',
  '..00111100..',
  '.0332222210.',
  '032211111110',
  '021111111110',
  '000000000000',
];

// Scramble Drone (12x9)
export const SPRITE_DRONE = [
  '...000000...',
  '.0044332200.',
  '044311112210',
  '032144441210',
  '021111111110',
  '.0022222200.',
  '...00..00...',
];

// Fast Interceptor Dart (13x7)
export const SPRITE_INTERCEPTOR = [
  '.....00000...',
  '...0044320...',
  '000443211000.',
  '0444433222440',
  '000332111000.',
  '...002210....',
  '.....000.....',
];

// UFO Saucer (14x8)
export const SPRITE_UFO = [
  '....000000....',
  '..0044443200..',
  '.044332222110.',
  '04141414141410',
  '03322222222110',
  '.002211111100.',
  '...00000000...',
];

// Tethered Mine (9x9)
export const SPRITE_MINE = [
  '....0....',
  '.0.040.0.',
  '..03320..',
  '.0344210.',
  '043412110',
  '.0222110.',
  '..01110..',
  '.0.010.0.',
  '....0....',
];

// Bomb projectile (7x5)
export const SPRITE_BOMB = [
  '.0000..',
  '0443200',
  '0321140',
  '.0000..',
];

// Parachute Supply Pod (10x13)
export const SPRITE_PARACHUTE_POD = [
  '.00044000.',
  '0443332220',
  '0322211110',
  '.0.0..0.0.',
  '..0.00.0..',
  '...0..0...',
  '..000000..',
  '.04444430.',
  '.04144120.',
  '.03144120.',
  '.02222210.',
  '..000000..',
];

// Mini life icon (10x5)
export const SPRITE_LIFE_ICON = [
  '..000.....',
  '.043200...',
  '034444440.',
  '.0223320..',
  '...000....',
];

// Weapon Pickup: Double Cannon (11x11) - twin parallel barrels
export const SPRITE_PWR_DOUBLE = [
  '..0000000..',
  '.044444440.',
  '04111111140',
  '04144444140',
  '04111111140',
  '04111111140',
  '04144444140',
  '04111111140',
  '03111111130',
  '.033333330.',
  '..0000000..',
];

// Weapon Pickup: Triple Spread Cannon (11x11) - 3-way fan
export const SPRITE_PWR_TRIPLE = [
  '..0000000..',
  '.044444440.',
  '04111144140',
  '04114411140',
  '04111111140',
  '04144444140',
  '04111111140',
  '04114411140',
  '03111144130',
  '.033333330.',
  '..0000000..',
];

// Weapon Pickup: Hyper Lazer (11x11) - crackling beam bolt
export const SPRITE_PWR_LASER = [
  '..0000000..',
  '.044444440.',
  '04111144140',
  '04111441140',
  '04114444140',
  '04144444140',
  '04111441140',
  '04114411140',
  '03144111130',
  '.033333330.',
  '..0000000..',
];

// Weapon Pickup: Mega Bomb Upgrade (11x11) - starburst warhead
export const SPRITE_PWR_MEGABOMB = [
  '..0000000..',
  '.044444440.',
  '04141114140',
  '04114141140',
  '04114441140',
  '04144444140',
  '04114441140',
  '04114141140',
  '03141114130',
  '.033333330.',
  '..0000000..',
];

// Life Pickup: Extra Reserve Ship / Heart Capsule (11x11)
export const SPRITE_PWR_LIFE = [
  '..0000000..',
  '.044444440.',
  '04111111140',
  '04144144140',
  '04444444440',
  '04444444440',
  '04144444140',
  '04114441140',
  '03111411130',
  '.033333330.',
  '..0000000..',
];

// Mega Bomb projectile (9x6)
export const SPRITE_MEGA_BOMB = [
  '..00000..',
  '.0444430.',
  '044444440',
  '043444340',
  '.0322220.',
  '..00000..',
];

const spriteCache = new Map();

/**
 * Pre-bake a sprite matrix into a tiny offscreen HTMLCanvasElement for fast 320x200 blitting.
 */
export function getSpriteCanvas(key, matrix, flashWhite = false) {
  const cacheKey = flashWhite ? `${key}_flash` : key;
  if (spriteCache.has(cacheKey)) return spriteCache.get(cacheKey);

  const h = matrix.length;
  const w = matrix[0].length;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  for (let y = 0; y < h; y++) {
    const row = matrix[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      ctx.fillStyle = flashWhite ? '#ffffff' : (PALETTE[ch] || '#ffffff');
      ctx.fillRect(x, y, 1, 1);
    }
  }
  spriteCache.set(cacheKey, c);
  return c;
}

export function drawSprite(ctx, key, matrix, x, y, options = {}) {
  const { flash = false, flipX = false } = options;
  const img = getSpriteCanvas(key, matrix, flash);
  const ix = Math.round(x - img.width / 2);
  const iy = Math.round(y - img.height / 2);

  if (flipX) {
    ctx.save();
    ctx.translate(ix + img.width, iy);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(img, ix, iy);
  }
}
