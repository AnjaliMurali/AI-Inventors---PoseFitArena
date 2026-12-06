export function point(pose, name, minScore = 0.25) {
  const p = pose?.keypoints?.find(k => k.name === name);
  return p && (p.score ?? 0) >= minScore ? p : null;
}

export function angle(a, b, c) {
  if (!a || !b || !c) return null;
  const radians = Math.atan2(c.y - b.y, c.x - b.x) -
                  Math.atan2(a.y - b.y, a.x - b.x);
  let degrees = Math.abs(radians * 180 / Math.PI);
  if (degrees > 180) degrees = 360 - degrees;
  return degrees;
}

export function midpoint(a, b) {
  if (!a || !b) return null;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function visible(pose, names, minScore = 0.25) {
  return names.every(n => !!point(pose, n, minScore));
}
