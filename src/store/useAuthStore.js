import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export const useAuthStore = create((set) => ({
  user: null,
  profile: null,
  loading: true,

  initAuth: async () => {
    set({ loading: true });
    const { data: { session } } = await supabase.auth.getSession();

    if (!session?.user) {
      set({ user: null, profile: null, loading: false });
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('id, full_name, phone, role')
      .eq('id', session.user.id)
      .single();

    set({ user: session.user, profile: profile ?? null, loading: false });
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, profile: null });
  },
}));
