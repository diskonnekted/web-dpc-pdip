import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const XP_PER_LEVEL = 2000;

interface YouthModeState {
  isYouthMode: boolean;
  xp: number;
  level: number;
  toggleYouthMode: () => void;
  setYouthMode: (val: boolean) => void;
  addXp: (amount: number) => void;
}

export const useYouthModeStore = create<YouthModeState>()(
  persist(
    (set) => ({
      isYouthMode: false,
      xp: 0, // XP asli: mulai dari nol, terkumpul dari aktivitas kader
      level: 1,
      toggleYouthMode: () => {
        set((state) => {
          const newState = !state.isYouthMode;
          if (newState) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
          return { isYouthMode: newState };
        });
      },
      setYouthMode: (val) => {
        set(() => {
          if (val) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
          return { isYouthMode: val };
        });
      },
      addXp: (amount) =>
        set((state) => {
          const xp = state.xp + amount;
          return { xp, level: 1 + Math.floor(xp / XP_PER_LEVEL) };
        }),
    }),
    {
      name: 'genz-progress', // key localStorage
      // hanya XP & level yang persisten; isYouthMode mengikuti path /genz
      partialize: (state) => ({ xp: state.xp, level: state.level }),
    }
  )
);

export { XP_PER_LEVEL };
