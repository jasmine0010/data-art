import './style.css'
import { initGPU } from './gpu';
import shaderCode from './shaders/field.wgsl';

const canvas = document.getElementById('gpu') as HTMLCanvasElement;

resize();
window.addEventListener('resize', resize);

const { device, context, format } = await initGPU(canvas);

const module = device.createShaderModule({
  code: shaderCode
});

const pipeline = device.createRenderPipeline({
  layout: 'auto',
  vertex: { module, entryPoint: 'vs' },
  fragment: { module, entryPoint: 'fs', targets: [{ format }] }
});

const uniforms = new Float32Array(4);
const uniformBuffer = device.createBuffer({
  size: uniforms.byteLength,
  usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
});

const bindGroup = device.createBindGroup({
  layout: pipeline.getBindGroupLayout(0),
  entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
});

const DT = 1 / 120;
let last = performance.now();
let accumulator = 0;
let simTime = 0;
let paused = false;
let view = 1;
let frameCount = 0;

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
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, bindGroup);
  pass.draw(3);
  pass.end();
  device.queue.submit([encoder.finish()]);
}

function resize() {
  const ratio = Math.min(2, devicePixelRatio);
  canvas.width = canvas.clientWidth * ratio;
  canvas.height = canvas.clientHeight * ratio;
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    paused = !paused;
    e.preventDefault();
  } else if (e.key === '1') {
    view = 1;
  } else if (e.key === '2') {
    view = 2;
  } else if (e.key === '3') {
    view = 3;
  } else if (e.key === '4') {
    view = 4;
  }
});