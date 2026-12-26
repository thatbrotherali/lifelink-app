/** A drawing is a list of strokes, so that the last one can always be taken back. */
export const WIDTH = 1200;
export const HEIGHT = 900;
/** Colours of the drawing itself, on white paper in every theme. Text: `create.draw.colour.<name>`. */
export const COLOURS = { ink: '#17222a', blue: '#1669a8', green: '#2f7d4f', red: '#b8322a', yellow: '#e2a400', brown: '#7a4a2a' } as const;
export type Colour = keyof typeof COLOURS;
export const PENS = { thin: 5, medium: 14, thick: 36 } as const;
export type Pen = keyof typeof PENS;

export interface Stroke {
  colour: Colour | 'rubber';
  pen: Pen;
  /** x, y, x, y and so on, in whole units of the paper. */
  points: number[];
}
export interface Drawing {
  strokes: Stroke[];
}

export function drawStroke(c: CanvasRenderingContext2D, s: Stroke): void {
  c.strokeStyle = c.fillStyle = s.colour === 'rubber' ? '#ffffff' : COLOURS[s.colour];
  c.lineWidth = PENS[s.pen] * (s.colour === 'rubber' ? 2 : 1);
  c.lineCap = c.lineJoin = 'round';
  const [x = 0, y = 0] = s.points;
  c.beginPath();
  if (s.points.length <= 2) {
    c.arc(x, y, c.lineWidth / 2, 0, Math.PI * 2);
    return c.fill();
  }
  c.moveTo(x, y);
  // Curves through the middles of the points: smoother than straight pieces.
  for (let i = 2; i < s.points.length - 2; i += 2) {
    const px = s.points[i]!, py = s.points[i + 1]!;
    c.quadraticCurveTo(px, py, (px + s.points[i + 2]!) / 2, (py + s.points[i + 3]!) / 2);
  }
  c.lineTo(s.points.at(-2)!, s.points.at(-1)!);
  c.stroke();
}

export function drawAll(canvas: HTMLCanvasElement, strokes: Stroke[]): void {
  const c = canvas.getContext('2d');
  if (!c) return;
  c.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, WIDTH, HEIGHT);
  for (const s of strokes) drawStroke(c, s);
}

function paint(strokes: Stroke[], width: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round((width * HEIGHT) / WIDTH);
  drawAll(canvas, strokes);
  return canvas;
}
export const previewOf = (strokes: Stroke[]): string => paint(strokes, 160).toDataURL('image/png');
export const pictureOf = (strokes: Stroke[]): Promise<Blob> =>
  new Promise((done, fail) => paint(strokes, WIDTH).toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/png'));
