import { create } from 'zustand';
import { isCloudEnabled, supabase } from '../config/supabase.js';
import { useLearningStore } from './useLearningStore.js';
import {
  clearGuestDraftStorage,
  fetchCloudSnapshot,
  mergeGuestIntoCloud,
  readUnmergedGuestState,
} from '../services/syncService.js';

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  loading: isCloudEnabled,
  pendingGuestMerge: null, // { guestState, cloudSnapshot }
  authError: null,

  initAuth: async () => {
    if (!isCloudEnabled || !supabase) {
      set({ loading: false });
      return;
    }

    const { data } = await supabase.auth.getSession();
    if (data?.session?.user) {
      await get().handleSignedInUser(data.session.user);
    } else {
      set({ loading: false });
    }

    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        await get().handleSignedInUser(session.user);
      } else if (event === 'SIGNED_OUT') {
        const prevUid = get().user?.id || null;
        useLearningStore.getState().switchNamespace(null, prevUid);
        set({ user: null, profile: null, pendingGuestMerge: null, loading: false });
      }
    });
  },

  handleSignedInUser: async (user) => {
    try {
      const guestDraft = readUnmergedGuestState();
      useLearningStore.getState().switchNamespace(user.id, null);
      const snapshot = await fetchCloudSnapshot(user.id);
      if (snapshot) {
        useLearningStore.getState().hydrateFromCloudSnapshot(snapshot);
      }
      set({
        user,
        profile: snapshot?.profile || null,
        loading: false,
        pendingGuestMerge: guestDraft ? { guestState: guestDraft, cloudSnapshot: snapshot } : null,
      });
    } catch (err) {
      set({ user, loading: false, authError: err.message });
    }
  },

  confirmGuestMerge: async () => {
    const { user, pendingGuestMerge } = get();
    if (!user || !pendingGuestMerge) return;
    const updatedSnapshot = await mergeGuestIntoCloud(
      user.id,
      pendingGuestMerge.guestState,
      pendingGuestMerge.cloudSnapshot
    );
    if (updatedSnapshot) {
      useLearningStore.getState().hydrateFromCloudSnapshot(updatedSnapshot);
    }
    set({ pendingGuestMerge: null });
  },

  discardGuestMerge: () => {
    clearGuestDraftStorage();
    set({ pendingGuestMerge: null });
  },

  signInWithGoogle: async () => {
    if (!supabase) return;
    set({ authError: null });
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) set({ authError: error.message });
  },

  signInWithEmail: async (email, password) => {
    if (!supabase) return;
    set({ authError: null });
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  },

  signUpWithEmail: async (email, password, displayName) => {
    if (!supabase) return;
    set({ authError: null });
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: displayName || 'Learner' } },
    });
    if (error) throw error;
  },

  signOut: async () => {
    const prevUid = get().user?.id || null;
    if (supabase) await supabase.auth.signOut();
    useLearningStore.getState().switchNamespace(null, prevUid);
    set({ user: null, profile: null, pendingGuestMerge: null });
  },
}));
