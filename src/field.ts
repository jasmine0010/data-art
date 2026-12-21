import fieldShaderCode from './shaders/field.wgsl';

export function createField(device: GPUDevice, format: GPUTextureFormat, uniformBuffer: GPUBuffer) {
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

  const draw = (pass: GPURenderPassEncoder) => {
    pass.setPipeline(fieldPipeline);
    pass.setBindGroup(0, fieldBindGroup);
    pass.draw(3);
  };

  return { draw };
}