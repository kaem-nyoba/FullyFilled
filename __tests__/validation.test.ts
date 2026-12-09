import {
  displayNameFromEmail,
  parseBody,
  parseWeight,
  validateLogin,
  validateRegister,
} from '@/utils/validation';

describe('validateLogin', () => {
  it('lolos untuk email dan kata sandi yang benar', () => {
    expect(validateLogin('demo@fullyfilled.app', 'Demo1234')).toEqual({});
  });

  it('menolak email kosong dan kata sandi kosong', () => {
    const errors = validateLogin('  ', '');
    expect(errors.email).toBe('Isi email dulu ya.');
    expect(errors.password).toBe('Isi kata sandi dulu ya.');
  });

  it('menolak email tanpa domain yang lengkap', () => {
    expect(validateLogin('nama@email', 'Demo1234').email).toMatch(/Format email/);
    expect(validateLogin('nama.email.com', 'Demo1234').email).toMatch(/Format email/);
  });

  it('menolak kata sandi kurang dari 8 karakter dan menyebut panjangnya', () => {
    expect(validateLogin('a@b.co', 'abc123').password).toBe('Minimal 8 karakter. Sekarang baru 6.');
  });
});

describe('validateRegister', () => {
  it('menolak nama kosong dan konfirmasi yang berbeda', () => {
    const errors = validateRegister('', 'a@b.co', 'Demo1234', 'Demo12345');
    expect(errors.name).toBeDefined();
    expect(errors.confirm).toBe('Kata sandinya belum sama.');
  });

  it('lolos kalau semuanya benar', () => {
    expect(validateRegister('Kenneth', 'a@b.co', 'Demo1234', 'Demo1234')).toEqual({});
  });
});

describe('parseWeight', () => {
  it('menerima koma maupun titik desimal', () => {
    expect(parseWeight('68,5')).toBe(68.5);
    expect(parseWeight('68.5')).toBe(68.5);
  });

  it('menolak di luar 30–300 kg dan bukan angka', () => {
    expect(parseWeight('29')).toBeNull();
    expect(parseWeight('301')).toBeNull();
    expect(parseWeight('abc')).toBeNull();
    expect(parseWeight('')).toBeNull();
  });
});

describe('displayNameFromEmail', () => {
  it('mengambil nama depan dengan huruf kapital di awal', () => {
    expect(displayNameFromEmail('kenneth@email.com')).toBe('Kenneth');
    expect(displayNameFromEmail('demo.user@x.id')).toBe('Demo');
  });

  it('memakai "Teman" kalau kosong', () => {
    expect(displayNameFromEmail('')).toBe('Teman');
  });
});

describe('parseBody (data tubuh: diisi ketiganya atau kosong semua)', () => {
  it('kosong semua → body null tanpa error', () => {
    expect(parseBody('', '', null)).toEqual({ body: null, errors: {} });
  });

  it('lengkap dan valid → body terisi', () => {
    expect(parseBody('170', '21', 'male').body).toEqual({ heightCm: 170, ageYears: 21, sex: 'male' });
  });

  it('hanya sebagian → error pada field yang kurang', () => {
    const { body, errors } = parseBody('170', '', null);
    expect(body).toBeNull();
    expect(errors.ageYears).toMatch(/Isi umur/);
    expect(errors.sex).toMatch(/jenis kelamin/);
    expect(errors.heightCm).toBeUndefined();
  });

  it('di luar rentang → error (tinggi 100–250, umur 13–100)', () => {
    expect(parseBody('50', '21', 'female').errors.heightCm).toBe('Tinggi 100–250 cm.');
    expect(parseBody('170', '12', 'female').errors.ageYears).toBe('Umur 13–100 tahun.');
  });
});
