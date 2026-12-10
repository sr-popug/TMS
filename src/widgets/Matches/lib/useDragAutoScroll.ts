'use client';

import { useEffect } from 'react';

const EDGE = 100; // зона у края окна, px
const MAX_SPEED = 18; // максимальный шаг прокрутки за кадр, px

/** Прокручивает страницу, пока перетаскиваемый элемент удерживают у края. */
export function useDragAutoScroll(active: boolean) {
  useEffect(() => {
    if (!active) return;

    let pointerY: number | null = null;
    let frame = 0;

    const handleDragOver = (event: DragEvent) => {
      pointerY = event.clientY;
    };

    const tick = () => {
      if (pointerY != null) {
        const height = window.innerHeight;
        let delta = 0;

        if (pointerY < EDGE) {
          delta = -Math.ceil(((EDGE - pointerY) / EDGE) * MAX_SPEED);
        } else if (pointerY > height - EDGE) {
          delta = Math.ceil(((pointerY - (height - EDGE)) / EDGE) * MAX_SPEED);
        }

        if (delta !== 0) window.scrollBy(0, delta);
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    document.addEventListener('dragover', handleDragOver);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('dragover', handleDragOver);
    };
  }, [active]);
}
