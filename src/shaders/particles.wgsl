#include common.wgsl;

@group(0) @binding(0) var<uniform> u : Uniforms;
@group(0) @binding(1) var<storage, read> particles: array<vec2f>;

const STRIPES = 8;
const CYCLE = 4.0;

@vertex
fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
    let ppu = px_per_unit(u.res);
    let clip = particles[i].xy * ppu / (0.5 * u.res);
    return vec4f(clip, 0.0, 1.0);
}

@fragment
fn fs(@builtin(position) frag: vec4f) -> @location(0) vec4f {
    return vec4f(0.92, 0.90, 0.85, 1.0) * 0.5;
}