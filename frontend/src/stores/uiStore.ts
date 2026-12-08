import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { safeStorage } from "@/stores/authStore";
import { TemplateItem } from "@/types/api";
import { SupportedLang } from "@/utils/i18n";

export interface ToastItem {
  id: string;
  title: string;
  variant: "success" | "error" | "info";
}

interface UiState {
  siteLang: SupportedLang;
  currency: "INR" | "USD";
  recentlyViewed: TemplateItem[];
  compareList: TemplateItem[];
  toasts: ToastItem[];
  setSiteLang: (lang: SupportedLang) => void;
  setCurrency: (currency: "INR" | "USD") => void;
  addRecentlyViewed: (tpl: TemplateItem) => void;
  toggleCompare: (tpl: TemplateItem) => void;
  clearCompare: () => void;
  pushToast: (title: string, variant?: "success" | "error" | "info") => void;
  dismissToast: (id: string) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      siteLang: "en",
      currency: "INR",
      recentlyViewed: [],
      compareList: [],
      toasts: [],
      setSiteLang: (siteLang) => set({ siteLang }),
      setCurrency: (currency) => set({ currency }),
      addRecentlyViewed: (tpl) => {
        const list = get().recentlyViewed.filter((item) => item.id !== tpl.id);
        set({ recentlyViewed: [tpl, ...list].slice(0, 8) });
      },
      toggleCompare: (tpl) => {
        const exists = get().compareList.some((i) => i.id === tpl.id);
        if (exists) {
          set({ compareList: get().compareList.filter((i) => i.id !== tpl.id) });
        } else {
          set({ compareList: [...get().compareList.slice(-2), tpl] });
        }
      },
      clearCompare: () => set({ compareList: [] }),
      pushToast: (title, variant = "info") => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set({ toasts: [...get().toasts, { id, title, variant }] });
        setTimeout(() => get().dismissToast(id), 4500);
      },
      dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
    }),
    {
      name: "pranaya-ui-storage",
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        siteLang: state.siteLang,
        currency: state.currency,
        recentlyViewed: state.recentlyViewed,
      }),
    }
  )
);
