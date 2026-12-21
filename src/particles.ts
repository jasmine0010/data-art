import particleShaderCode from './shaders/particles.wgsl';

export function createParticles(device: GPUDevice, format: GPUTextureFormat, uniformBuffer: GPUBuffer, count: number) {
  const particles = new Float32Array(count * 2);

  for (let i = 0; i < count; i++) {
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

  const draw = (pass: GPURenderPassEncoder) => {
    pass.setPipeline(particlePipeline);
    pass.setBindGroup(0, particleBindGroup);
    pass.draw(count);
  }

  return { draw };
}