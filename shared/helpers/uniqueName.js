/**
 * Unique captions / names for automation rows (PW_ prefix + run stamp).
 */

function runStamp() {
  return Date.now();
}

/** Unique field or list caption: `prefix` plus a timestamp. */
function uniqueCaption(prefix) {
  return `${prefix}_${runStamp()}`;
}

/** Unique caption/list name of exact `length` using a run stamp. */
function uniqueOfLength(length, stamp, pad = 'A') {
  const seed = `PW${stamp}`;
  if (length <= seed.length) return `${seed}${pad.repeat(length)}`.slice(0, length);
  return seed + pad.repeat(length - seed.length);
}

module.exports = { uniqueCaption, uniqueOfLength, runStamp };
