const AMBIGUOUS = /[0Oo1lI]/g;

const SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*_-+=?',
};

export type PasswordOptions = {
  length: number;
  lower: boolean;
  upper: boolean;
  digits: boolean;
  symbols: boolean;
  avoidAmbiguous: boolean;
};

function randomIndex(max: number) {
  if (max <= 1) return 0;
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % max;
}

function pick(pool: string) {
  return pool[randomIndex(pool.length)];
}

export function generatePassword(options: PasswordOptions) {
  const pools = (Object.keys(SETS) as (keyof typeof SETS)[])
    .filter((key) => options[key])
    .map((key) => (options.avoidAmbiguous ? SETS[key].replace(AMBIGUOUS, '') : SETS[key]))
    .filter(Boolean);
  if (!pools.length) throw new Error('Pick at least one character set.');
  const length = Math.min(128, Math.max(4, Math.round(options.length)));
  const alphabet = pools.join('');
  const chars: string[] = [];
  for (const pool of pools) {
    if (chars.length < length) chars.push(pick(pool));
  }
  while (chars.length < length) chars.push(pick(alphabet));
  for (let index = chars.length - 1; index > 0; index -= 1) {
    const swap = randomIndex(index + 1);
    [chars[index], chars[swap]] = [chars[swap], chars[index]];
  }
  return { password: chars.join(''), alphabetSize: alphabet.length, bits: length * Math.log2(alphabet.length) };
}

export function strengthLabel(bits: number) {
  if (bits < 40) return 'Weak';
  if (bits < 60) return 'Fair';
  if (bits < 80) return 'Good';
  return 'Strong';
}
