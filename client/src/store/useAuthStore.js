import { create } from 'zustand';
import { isCloudEnabled, supabase } from '../config/supabase.js';
import { useLearningStore } from './useLearningStore.js';
import {
  clearGuestDraftStorage,
  clearPendingGuestState,
  fetchCloudSnapshot,
  flushPendingSyncs,
  mergeGuestIntoCloud,
  readUnmergedGuestState,
  setSyncStatusListener,
} from '../services/syncService.js';

let authSubscription = null;

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  loading: isCloudEnabled,
  pendingGuestMerge: null, // { guestState, cloudSnapshot }
  authError: null,

  initAuth: async () => {
    setSyncStatusListener((status) => {
      useLearningStore.getState().setSyncStatus(status);
    });

    if (!isCloudEnabled || !supabase) {
      set({ loading: false });
      return () => {};
    }

    const { data } = await supabase.auth.getSession();
    if (data?.session?.user) {
      await get().handleSignedInUser(data.session.user);
    } else {
      set({ loading: false });
    }

    if (authSubscription) {
      authSubscription.unsubscribe();
      authSubscription = null;
    }

    // Avoid async Supabase calls directly inside onAuthStateChange callback (deadlock risk)
    const { data: listenerData } = supabase.auth.onAuthStateChange((event, session) => {
      setTimeout(() => {
        if (event === 'SIGNED_IN' && session?.user) {
          get().handleSignedInUser(session.user);
        } else if (event === 'SIGNED_OUT') {
          const prevUid = get().user?.id || null;
          useLearningStore.getState().switchNamespace(null, prevUid);
          set({ user: null, profile: null, pendingGuestMerge: null, loading: false });
        }
      }, 0);
    });

    authSubscription = listenerData?.subscription || null;
    return () => {
      authSubscription?.unsubscribe();
      authSubscription = null;
    };
  },

  handleSignedInUser: async (user) => {
    try {
      const guestDraft = readUnmergedGuestState();
      useLearningStore.getState().switchNamespace(user.id, null);
      const snapshot = await fetchCloudSnapshot(user.id);
      if (snapshot) {
        useLearningStore.getState().hydrateFromCloudSnapshot(snapshot);
      } else {
        useLearningStore.getState().setSyncStatus('offline');
      }
      set({
        user,
        profile: snapshot?.profile || null,
        loading: false,
        authError: null,
        pendingGuestMerge:
          guestDraft && snapshot ? { guestState: guestDraft, cloudSnapshot: snapshot } : null,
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
    clearPendingGuestState();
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
    if (error) {
      set({ authError: error.message });
      throw error;
    }
  },

  signUpWithEmail: async (email, password, displayName) => {
    if (!supabase) return;
    set({ authError: null });
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: displayName || 'Learner' },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) {
      set({ authError: error.message });
      throw error;
    }
  },

  signOut: async () => {
    const prevUid = get().user?.id || null;
    await flushPendingSyncs();
    if (supabase) await supabase.auth.signOut();
    useLearningStore.getState().switchNamespace(null, prevUid);
    set({ user: null, profile: null, pendingGuestMerge: null, authError: null });
  },
}));
