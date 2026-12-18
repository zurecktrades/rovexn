// src/store/useThemeStore.js
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: 'light', // default
      toggleTheme: () => {
        const next = get().theme === 'light' ? 'dark' : 'light';
        document.documentElement.classList.toggle('dark', next === 'dark');
        set({ theme: next });
      },
      initTheme: () => {
        const current = get().theme;
        document.documentElement.classList.toggle('dark', current === 'dark');
      },
    }),
    { name: 'Rovexn-theme' }
  )
);
