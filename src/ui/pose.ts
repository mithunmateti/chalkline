import type { PoseLandmarker } from '@mediapipe/tasks-vision';

let model: Promise<PoseLandmarker> | null = null;
/** The model ships with the app and runs here. Photos never leave the device. */
export const getModel = () => (model ??= import('@mediapipe/tasks-vision').then(({ PoseLandmarker }) => {
  const at = (f: string) => new URL(`./pose/${f}`, document.baseURI).toString();
  return PoseLandmarker.createFromOptions({ wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') }, { baseOptions: { modelAssetPath: at('pose_landmarker_lite.task'), delegate: 'CPU' }, runningMode: 'IMAGE', numPoses: 1 });
}).catch((e) => { model = null; throw e; }));

/** Finds the person and paints over their head. Returns false when nobody is found, so nothing uncovered is ever sent. */
export async function coverFace(canvas: HTMLCanvasElement): Promise<boolean> {
  const p = (await getModel()).detect(canvas).landmarks[0];
  if (!p) return false;
  const at = p.map((q) => ({ x: q.x * canvas.width, y: q.y * canvas.height })), face = at.slice(0, 11), mid = (v: 'x' | 'y') => face.reduce((s, q) => s + q[v], 0) / face.length, x = mid('x'), y = mid('y');
  // Shoulders and body length keep the cover big enough when the face is small, blurred or side-on.
  const far = Math.max(...face.map((q) => Math.hypot(q.x - x, q.y - y))), r = Math.max(far * 1.9, Math.hypot(at[11].x - at[12].x, at[11].y - at[12].y) * 0.38, Math.abs((at[23].y + at[24].y - at[11].y - at[12].y) / 2) * 0.24);
  const g = canvas.getContext('2d')!; g.fillStyle = '#1E1F26'; g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill();
  return true;
}
