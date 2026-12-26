import { Eraser, Trash, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '@/core';
import { Button, SegmentedControl, TextField } from '@/ui';
import { COLOURS, drawAll, drawStroke, HEIGHT, PENS, pictureOf, previewOf, WIDTH, type Colour, type Pen, type Stroke } from './drawing';
import { useAutosave } from './useAutosave';
import { WorkActions } from './WorkActions';
import { fileOf, saveWork, type Work } from './works';

const CLOSE = 2;

export function DrawingWork({ id, work, strokes: saved }: { id: string; work?: Work; strokes: Stroke[] }) {
  const t = useT();
  const [title, setTitle] = useState(work?.title ?? '');
  const [strokes, setStrokes] = useState(saved);
  const [colour, setColour] = useState<Stroke['colour']>('ink');
  const [pen, setPen] = useState<Pen>('medium');
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef<{ pointer: number; stroke: Stroke }>(undefined);
  const { state, changed, drop } = useAutosave(() => saveWork(id, { kind: 'drawing', title: title.trim(), preview: previewOf(strokes) }, { drawing: { strokes } }));
  useEffect(() => { if (canvas.current) drawAll(canvas.current, strokes); }, [strokes]);

  const at = (e: React.PointerEvent): [number, number] => {
    const box = canvas.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - box.left) / box.width) * WIDTH), Math.round(((e.clientY - box.top) / box.height) * HEIGHT)];
  };
  const change = useCallback((next: (old: Stroke[]) => Stroke[]) => { setStrokes(next); changed(); }, [changed]);
  const down = (e: React.PointerEvent) => {
    // One finger draws. A second one, or the other mouse button, is not a stroke.
    if (current.current || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    current.current = { pointer: e.pointerId, stroke: { colour, pen, points: at(e) } };
    drawStroke(canvas.current!.getContext('2d')!, current.current.stroke);
  };
  const move = (e: React.PointerEvent) => {
    const now = current.current;
    if (now?.pointer !== e.pointerId) return;
    const [x, y] = at(e);
    const p = now.stroke.points;
    if (Math.hypot(x - p.at(-2)!, y - p.at(-1)!) < CLOSE) return;
    p.push(x, y);
    drawStroke(canvas.current!.getContext('2d')!, { ...now.stroke, points: p.slice(-6) });
  };
  const up = (e: React.PointerEvent) => {
    const now = current.current;
    if (now?.pointer !== e.pointerId) return;
    current.current = undefined;
    change((old) => [...old, now.stroke]);
  };
  return (
    <div className="create-draw">
      <canvas
        ref={canvas} width={WIDTH} height={HEIGHT} className="create-draw__paper" role="img" aria-label={t('create.draw.paper', { count: strokes.length })}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      />
      <div className="ll-stack create-draw__tools">
        <fieldset className="create-draw__colours">
          <legend>{t('create.draw.colour')}</legend>
          <div>
            {(Object.keys(COLOURS) as Colour[]).map((c) => (
              <label key={c}>
                <input type="radio" name="colour" checked={colour === c} onChange={() => setColour(c)} />
                <span style={{ background: COLOURS[c] }}><span className="ll-visually-hidden">{t(`create.draw.colour.${c}`)}</span></span>
              </label>
            ))}
            <label>
              <input type="radio" name="colour" checked={colour === 'rubber'} onChange={() => setColour('rubber')} />
              <span className="create-draw__rubber"><Eraser size={22} aria-hidden /><span className="ll-visually-hidden">{t('create.draw.rubber')}</span></span>
            </label>
          </div>
        </fieldset>
        <SegmentedControl label={t('create.draw.pen')} value={pen} onChange={setPen} options={(Object.keys(PENS) as Pen[]).map((p) => ({ value: p, label: t(`create.draw.pen.${p}`) }))} />
        <div className="ll-row">
          <Button icon={Undo2} disabled={strokes.length === 0} onClick={() => change((old) => old.slice(0, -1))}>{t('create.draw.undo')}</Button>
          <Button variant="quiet" icon={Trash} disabled={strokes.length === 0} onClick={() => change(() => [])}>{t('create.draw.clear')}</Button>
        </div>
        <TextField label={t('create.make.titleField')} optional value={title} maxLength={120} onChange={(e) => { setTitle(e.target.value); changed(); }} />
        <WorkActions id={id} state={state} empty={strokes.length === 0 && !title.trim()} onDrop={drop} file={async () => fileOf(title, t('create.make.untitled.drawing'), await pictureOf(strokes))} />
      </div>
    </div>
  );
}
