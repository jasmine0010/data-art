struct Uniforms {
    res: vec2f,
    t : f32,
    view: f32,
};
@group(0) @binding(0) var<uniform> u : Uniforms;

const SCALE = 0.45;
const CORE_RADIUS = 0.25;
const VORT_CORE = 1.0 / CORE_RADIUS * 2.0;
const STRIPES = 8;
const CYCLE = 4.0;
const TIME_SCALE = 0.25;

@vertex
fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
    var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
    return vec4f(p[i], 0.0, 1.0);
}

fn velocity(p: vec2f) -> vec2f {
    let r = length(p);
    let v_theta = select(CORE_RADIUS / max(r, 1e-4), r / CORE_RADIUS, r < CORE_RADIUS);

    let e_r = p / max(r, 1e-4);
    let e_theta = vec2f(-e_r.y, e_r.x);
    let vel = v_theta * e_theta;

    return vel;
}

@fragment
fn fs(@builtin(position) frag: vec4f) -> @location(0) vec4f {
    let px_per_unit = min(u.res.x, u.res.y) * SCALE;
    let dx = 1 / px_per_unit;
    var p = (frag.xy - 0.5 * u.res.xy) / px_per_unit;
    p.y = -p.y;
    let r = length(p);
    let theta = atan2(p.y, p.x);
    let vel = velocity(p);
    let ang_vel = select(CORE_RADIUS / max(r * r, 1e-8), 1.0 / CORE_RADIUS, r < CORE_RADIUS);

    let dvy_dx = (velocity(p + vec2f(dx, 0.0)).y - velocity(p - vec2f(dx, 0.0))).y / (2 * dx);
    let dvx_dy = (velocity(p + vec2f(0.0, dx)).x - velocity(p - vec2f(0.0, dx))).x / (2 * dx);
    let vorticity = dvy_dx - dvx_dy;
    let vort_exact = select(0.0, 2.0 / CORE_RADIUS, r < CORE_RADIUS);

    let t = u.t * TIME_SCALE;
    let c = 0.5 + 0.5 * cos(STRIPES * (theta - ang_vel * t));
    
    if (u.view == 1.0) {
        return vec4f(0.5 + 0.5 * vel.x, 0.5 + 0.5 * vel.y, 0.5, 1.0);
    } else if (u.view == 2.0) {
        return vec4f(c, c, c, 1.0);
    } else if (u.view == 3.0) {
        let b = vorticity / VORT_CORE;
        return vec4f(b, b, b, 1.0);
    } else if (u.view == 4.0) {
        let b = 0.5 + 0.5 * (vorticity - vort_exact) / VORT_CORE;
        return vec4f(b, b, b, 1.0);
    }
    return vec4f(0, 0, 0 ,0);
}