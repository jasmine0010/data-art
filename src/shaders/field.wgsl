struct Uniforms {
    res: vec2f,
    time : f32,
    _pad: f32,
};
@group(0) @binding(0) var<uniform> u : Uniforms;

const SCALE = 0.45;
const A = 0.25;
const STRIPES = 8;
const CYCLE = 4.0;
const TIME_SCALE = 0.25;

@vertex
fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
    var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
    return vec4f(p[i], 0.0, 1.0);
}

@fragment
fn fs(@builtin(position) frag: vec4f) -> @location(0) vec4f {
    let L = min(u.res.x, u.res.y) * SCALE;
    var p = (frag.xy - 0.5 * u.res.xy) / L;
    p.y = -p.y;
    let theta = atan2(p.y, p.x);
    let r = length(p);

    let v_theta = select(A / max(r, 1e-4), r / A, r < A);
    let omega = select(A / max(r * r, 1e-8), 1.0 / A, r < A);

    let t = u.time * TIME_SCALE;
    let c = 0.5 + 0.5 * cos(STRIPES * (theta - omega * t));
    
    return vec4f(c, c, c, 1.0);
}