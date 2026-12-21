struct Uniforms {
  res: vec2f,
  t : f32,
  view: f32,
  dt: f32,
  _pad0: f32,
  _pad1: f32,
  _pad2: f32,
};

const SCALE = 0.45;
const CORE_RADIUS = 0.25;
const VORT_CORE = 1.0 / CORE_RADIUS * 2.0;
const TIME_SCALE = 0.25;

fn velocity(p: vec2f) -> vec2f {
  let r = length(p);
  let v_theta = select(CORE_RADIUS / max(r, 1e-4), r / CORE_RADIUS, r < CORE_RADIUS);

  let e_r = p / max(r, 1e-4);
  let e_theta = vec2f(-e_r.y, e_r.x);
  let vel = v_theta * e_theta;

  return vel;
}

fn px_per_unit(res: vec2f) -> f32 {
  return min(res.x, res.y) * SCALE;
}
