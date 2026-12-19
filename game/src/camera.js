// Chase camera and the one perspective projection every renderer shares.
export function chaseCamera(plane, view) {
  const heading = plane.heading;
  const pitch = plane.pitch * 0.45 - 0.055;
  const back = 40, up = 13.5;
  const fx = Math.sin(heading), fz = Math.cos(heading);
  const pos = {
    x: plane.x - fx * back,
    y: plane.y + up - plane.pitch * 10,
    z: plane.z - fz * back,
  };
  const fwd = {
    x: fx * Math.cos(pitch), y: Math.sin(pitch), z: fz * Math.cos(pitch),
  };
  const right = { x: Math.cos(heading), y: 0, z: -Math.sin(heading) };
  const upVec = {
    x: fwd.y * right.z - fwd.z * right.y,
    y: fwd.z * right.x - fwd.x * right.z,
    z: fwd.x * right.y - fwd.y * right.x,
  };
  return {
    pos, fwd, right, up: upVec, heading, pitch,
    cx: view.width / 2, cy: view.height * 0.52,
    focal: view.height * 1.02,
    width: view.width, height: view.height,
  };
}

// World point -> screen point, or null when behind the camera.
export function project(cam, x, y, z) {
  const dx = x - cam.pos.x, dy = y - cam.pos.y, dz = z - cam.pos.z;
  const cz = dx * cam.fwd.x + dy * cam.fwd.y + dz * cam.fwd.z;
  if (cz < 2) return null;
  const cx = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
  const cy = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;
  return {
    x: cam.cx + (cx / cz) * cam.focal,
    y: cam.cy - (cy / cz) * cam.focal,
    depth: cz,
    scale: cam.focal / cz,
  };
}

export function projectPolygon(ctx, cam, points) {
  let started = false;
  for (const p of points) {
    const s = project(cam, p.x, p.y, p.z);
    if (!s) return false;
    if (!started) { ctx.moveTo(s.x, s.y); started = true; }
    else ctx.lineTo(s.x, s.y);
  }
  ctx.closePath();
  return started;
}
