import './style.css'
import { initGPU } from './gpu';
import { createField } from './field';
import { createParticles } from './particles';

const DT = 1 / 120;
const N = 10000;

const canvas = document.getElementById('gpu') as HTMLCanvasElement;

resize();
window.addEventListener('resize', resize);

const { device, context, format } = await initGPU(canvas);

const uniforms = new Float32Array(4);
const uniformBuffer = device.createBuffer({
  size: uniforms.byteLength,
  usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
});

const field = createField(device, format, uniformBuffer);
const particles = createParticles(device, format, uniformBuffer, N);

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
  field.draw(pass);
  particles.draw(pass);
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