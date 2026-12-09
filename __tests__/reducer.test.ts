import { appReducer, emptyData, initialState } from '@/state/reducer';
import type { AppState, User } from '@/state/types';

const user: User = { id: 'u1', email: 'demo@fullyfilled.app', name: 'Demo', token: 'jwt-token' };
const signedIn: AppState = { ...initialState, hydrated: true, user };

describe('appReducer', () => {
  it('hydrate tanpa data → mulai dari kosong tapi sudah hydrated', () => {
    const state = appReducer(initialState, { type: 'hydrate', payload: null });
    expect(state).toEqual({ hydrated: true, ...emptyData });
  });

  it('sign-in menyimpan pengguna beserta token', () => {
    const state = appReducer({ ...initialState, hydrated: true }, { type: 'sign-in', user });
    expect(state.user?.token).toBe('jwt-token');
  });

  it('sign-out menghapus semua data akun (tidak bocor ke akun berikutnya)', () => {
    const withData = appReducer(signedIn, {
      type: 'save-profile',
      profile: { currentKg: 68, goalKg: 62, restrictions: [], savedAt: 1, body: null },
    });
    const state = appReducer(withData, { type: 'sign-out' });
    expect(state.user).toBeNull();
    expect(state.profile).toBeNull();
    expect(state.hydrated).toBe(true);
  });

  it('toggle-favorite menambah lalu menghapus', () => {
    const added = appReducer(signedIn, { type: 'toggle-favorite', kind: 'meals', id: 'soto-ayam' });
    expect(added.favorites.meals).toEqual(['soto-ayam']);
    const removed = appReducer(added, { type: 'toggle-favorite', kind: 'meals', id: 'soto-ayam' });
    expect(removed.favorites.meals).toEqual([]);
  });

  it('set-start menyimpan pilihan titik awal', () => {
    const state = appReducer(signedIn, {
      type: 'set-start',
      choice: { mode: 'manual', lat: -6.9, lng: 107.6 },
    });
    expect(state.startChoice).toEqual({ mode: 'manual', lat: -6.9, lng: 107.6 });
  });
});
