import { onMounted, onUnmounted } from 'vue';

import { GAME_CONFIG } from '@/engine/config/constants';
import { useGameStore } from '@/ui/stores/game';

export function useGameLoop(): void {
  const store = useGameStore();
  let frame = 0;
  let last = 0;
  let accumulator = 0;

  const stepFrame = (now: number): void => {
    if (last === 0) last = now;
    const deltaSeconds = Math.min(0.25, (now - last) / 1000);
    last = now;

    if (!store.paused) {
      accumulator += deltaSeconds * store.speed;
      let ticks = Math.floor(accumulator);
      if (ticks > GAME_CONFIG.maxTicksPerFrame) {
        ticks = GAME_CONFIG.maxTicksPerFrame;
        accumulator = 0;
      } else {
        accumulator -= ticks;
      }
      for (let i = 0; i < ticks; i += 1) {
        store.tickOnce();
      }
    } else {
      accumulator = 0;
    }

    frame = requestAnimationFrame(stepFrame);
  };

  onMounted(() => {
    frame = requestAnimationFrame(stepFrame);
  });

  onUnmounted(() => {
    cancelAnimationFrame(frame);
  });
}
