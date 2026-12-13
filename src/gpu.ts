export type GPU = {
    device: GPUDevice;
    context: GPUCanvasContext;
    format: GPUTextureFormat;
    canvas: HTMLCanvasElement;
};

export async function initGPU(
    canvas: HTMLCanvasElement,
    opts: {
        features?: GPUFeatureName[];
        alphaMode?: GPUCanvasAlphaMode;
    } = {},
): Promise<GPU> {
  if (!navigator.gpu) throw new Error('WebGPU is not supported in this browser.');

  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('No suitable GPU found.');

  const features = (opts.features ?? []).filter((f) => adapter.features.has(f));
  const device = await adapter.requestDevice({ requiredFeatures: features });

  device.lost.then((info) => {
    console.error('GPU device lost:', info.message);
    if (info.reason !== 'destroyed') location.reload();
  });

  device.addEventListener('uncapturederror', (e) =>
    console.error('WebGPU error:', (e as GPUUncapturedErrorEvent).error.message));

  const context = canvas.getContext('webgpu');
  if (!context) throw new Error('Could not get a WebGPU canvas context.');
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: opts.alphaMode ?? 'opaque' });

  return { device, context, format, canvas };
}