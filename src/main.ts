import './style.css'
import { initGPU } from './gpu';
import fieldShaderCode from './shaders/field.wgsl';
import particleShaderCode from './shaders/particles.wgsl';

const DT = 1 / 120;
const N = 10000;
const particles = new Float32Array(N * 2);

const canvas = document.getElementById('gpu') as HTMLCanvasElement;

resize();
window.addEventListener('resize', resize);

const { device, context, format } = await initGPU(canvas);

const uniforms = new Float32Array(4);
const uniformBuffer = device.createBuffer({
  size: uniforms.byteLength,
  usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
});

// field layer

const fieldModule = device.createShaderModule({
  code: fieldShaderCode,
});

const fieldPipeline = device.createRenderPipeline({
  layout: 'auto',
  vertex: { module: fieldModule, entryPoint: 'vs' },
  fragment: {
    module: fieldModule,
    entryPoint: 'fs',
    targets: [{ format }],
  },
});

const fieldBindGroup = device.createBindGroup({
  layout: fieldPipeline.getBindGroupLayout(0),
  entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
});

// particle layer

for (let i = 0; i < N; i++) {
  const angle = Math.random() * 2 * Math.PI;
  const radius = Math.sqrt(Math.random());
  particles[2*i] = radius * Math.cos(angle);
  particles[2*i + 1] = radius * Math.sin(angle);
}

const particleBuffer = device.createBuffer({
  size: particles.byteLength,
  usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
});

device.queue.writeBuffer(particleBuffer, 0, particles);

const particleModule = device.createShaderModule({
  code: particleShaderCode,
})

const particlePipeline = device.createRenderPipeline({
  layout: 'auto',
  vertex: { module: particleModule, entryPoint: 'vs' },
  fragment: {
    module: particleModule,
    entryPoint: 'fs',
    targets: [{
      format,
      blend: {
        color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
        alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
      },
    }],
  },
  primitive: { topology: 'point-list' },
});

const particleBindGroup = device.createBindGroup({
  layout: particlePipeline.getBindGroupLayout(0),
  entries: [
    { binding: 0, resource: { buffer: uniformBuffer } },
    { binding: 1, resource: { buffer: particleBuffer } },
  ],
});

let last = performance.now();
let accumulator = 0;
let simTime = 0;
let paused = false;
let view = 1;
let frameCount = 0;

function step() {
  simTime += DT;
}

function render() {
  uniforms.set([canvas.width, canvas.height, simTime, view]);
  device.queue.writeBuffer(uniformBuffer, 0, uniforms);

  const encoder = device.createCommandEncoder();
  const pass = encoder.beginRenderPass({
    colorAttachments: [{
      view: context.getCurrentTexture().createView(),
      loadOp: 'clear',
      storeOp: 'store',
      clearValue: { r: 0.027, g: 0.031, b: 0.039, a: 1 },
    }],
  });
  pass.setPipeline(fieldPipeline);
  pass.setBindGroup(0, fieldBindGroup);
  pass.draw(3);
  pass.setPipeline(particlePipeline);
  pass.setBindGroup(0, particleBindGroup);
  pass.draw(N);
  pass.end();
  device.queue.submit([encoder.finish()]);
}

function frame(now: number) {
  let steps = 0;

  if (!paused) {
    accumulator += Math.min((now - last) / 1000, 0.1);    // don't try to catch up if too behind
    while (accumulator >= DT) {
      step();
      accumulator -= DT;
      steps++;
    }
  }

  render();
  last = now;

  if (frameCount % 60 === 0) console.log(steps);
  frameCount++;
  
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function resize() {
  const ratio = Math.min(2, devicePixelRatio);
  canvas.width = canvas.clientWidth * ratio;
  canvas.height = canvas.clientHeight * ratio;
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    paused = !paused;
    e.preventDefault();
  } else if ('01234'.includes(e.key)) {
    view = Number(e.key);
  }
});