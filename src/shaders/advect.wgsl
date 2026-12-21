#include common.wgsl

@group(0) @binding(0) var<uniform> u : Uniforms;
@group(0) @binding(1) var<storage, read_write> particles : array<vec2f>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= arrayLength(&particles)) {
    return;
  }

  let p = particles[i];
  let k1 = velocity(p) * TIME_SCALE;
  let k2 = velocity(p + u.dt / 2 * k1) * TIME_SCALE;
  particles[i] = p + k2 * u.dt;
}
