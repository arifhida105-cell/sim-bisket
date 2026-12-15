import React, { useState } from 'react';
import { ArrowRight, Flame, Lock, Mail, ShieldCheck, Store, User, UserPlus } from 'lucide-react';
import { HERO_IMAGE } from '../data/initialState';
import { AccountType, UserAccount } from '../types/simBriket';
import { ImageWithFallback } from './ImageWithFallback';

interface AuthPortalProps {
  users: UserAccount[];
  onLogin: (user: UserAccount) => void;
  onRegister: (payload: Omit<UserAccount, 'id'>) => UserAccount;
}

export const AuthPortal: React.FC<AuthPortalProps> = ({ users, onLogin, onRegister }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login fields
  const [loginEmail, setLoginEmail] = useState<string>('cak.rudi@kuliner.id');
  const [loginPassword, setLoginPassword] = useState<string>('123');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Register fields
  const [regName, setRegName] = useState<string>('');
  const [regAccountType, setRegAccountType] = useState<AccountType>('B2B');
  const [regBusinessName, setRegBusinessName] = useState<string>('');
  const [regAddress, setRegAddress] = useState<string>('Surabaya, Jawa Timur');
  const [regPhone, setRegPhone] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPassword, setRegPassword] = useState<string>('');
  const [regError, setRegError] = useState<string | null>(null);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const matched = users.find(
      (u) => u.email.trim().toLowerCase() === loginEmail.trim().toLowerCase() && u.password === loginPassword
    );
    if (!matched) {
      setLoginError('Email atau kata sandi belum cocok. Gunakan tombol akses cepat demo di bawah jika perlu.');
      return;
    }
    onLogin(matched);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) {
      setRegError('Mohon lengkapi nama lengkap, email, dan kata sandi.');
      return;
    }

    const exists = users.some((u) => u.email.trim().toLowerCase() === regEmail.trim().toLowerCase());
    if (exists) {
      setRegError('Email ini sudah terdaftar. Silakan masuk melalui tab Login.');
      return;
    }

    const created = onRegister({
      name: regName.trim(),
      email: regEmail.trim().toLowerCase(),
      password: regPassword,
      accountType: regAccountType,
      businessName:
        regAccountType === 'B2B'
          ? regBusinessName.trim() || `Usaha ${regName.trim()}`
          : regAccountType === 'admin'
          ? 'Eco Briket Surabaya (Operasional)'
          : 'Rumah Tangga (Pribadi)',
      address: regAddress.trim() || 'Surabaya, Jawa Timur',
      phone: regPhone.trim() || '0812-0000-0000',
    });

    onLogin(created);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] px-4 py-8 sm:px-6 lg:px-8 lg:py-12 flex items-center justify-center">
      <div className="mx-auto grid w-full max-w-[1120px] grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-[#E5E1D8] bg-white lg:grid-cols-12">
        {/* Left: Editorial Brand Anchor */}
        <div className="relative flex flex-col justify-between bg-[#132A1E] p-7 text-[#FAF8F3] sm:p-10 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xl font-bold tracking-tight text-white">SIM-Briket</span>
              <span className="text-xs font-medium text-[#FBBF24]">Surabaya, Jawa Timur</span>
            </div>

            <div className="mt-6 overflow-hidden rounded-xl border border-white/15 bg-[#0D1E15]">
              <ImageWithFallback
                src={HERO_IMAGE}
                alt="Eco Briket Surabaya Green Energy for Culinary"
                className="h-44 w-full object-cover sm:h-52"
              />
            </div>

            <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              Green Energy for Culinary
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#C7D3CB]">
              Sistem Informasi Manajemen Produksi dan Pemesanan Briket untuk usaha Eco Briket Surabaya. Kelola
              pembelian B2B/B2C, lacak pengiriman real-time, serta pantau produksi, stok, dan titik impas (BEP) dalam
              satu aplikasi terpadu.
            </p>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-white/15 pt-5 text-xs">
            <div>
              <dt className="text-[#9EB0A4]">Nilai Kalor Hybrid</dt>
              <dd className="mt-1 font-mono font-semibold text-[#FBBF24] tabular-nums">6.200–6.500 kal/g</dd>
            </div>
            <div>
              <dt className="text-[#9EB0A4]">Durasi Bakar</dt>
              <dd className="mt-1 font-mono font-semibold text-white tabular-nums">90–120 menit</dd>
            </div>
          </dl>
        </div>

        {/* Right: Login & Register Forms */}
        <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-7">
          <div>
            {/* Segmented Switcher */}
            <div
              role="tablist"
              aria-label="Pilih Masuk atau Daftar"
              className="grid grid-cols-2 gap-1 rounded-lg border border-[#DCD6C8] bg-[#F2EFE6] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setLoginError(null);
                }}
                className={`rounded-md py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  mode === 'login' ? 'bg-[#1B4332] text-[#FAF8F3]' : 'text-[#445249] hover:text-[#132A1E]'
                }`}
              >
                Masuk (Login)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setRegError(null);
                }}
                className={`rounded-md py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  mode === 'register' ? 'bg-[#1B4332] text-[#FAF8F3]' : 'text-[#445249] hover:text-[#132A1E]'
                }`}
              >
                Daftar Akun (Register)
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#132A1E]">Selamat Datang di SIM-Briket</h2>
                  <p className="mt-1 text-xs text-[#55635A]">
                    Masuk sebagai pelanggan B2B/B2C atau Admin Operasional Eco Briket Surabaya.
                  </p>
                </div>

                {loginError && (
                  <div role="alert" className="rounded-lg border border-[#FCA5A5] bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
                    {loginError}
                  </div>
                )}

                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-[#34423A]">
                    Alamat Email
                  </label>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#66746B]" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="h-10 w-full rounded-lg border border-[#DCD6C8] bg-white pl-9 pr-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-[#34423A]">
                    Kata Sandi
                  </label>
                  <div className="relative mt-1">
                    <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#66746B]" />
                    <input
                      id="login-password"
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="h-10 w-full rounded-lg border border-[#DCD6C8] bg-white pl-9 pr-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-[#FAF8F3] cursor-pointer transition-colors hover:bg-[#132A1E]"
                >
                  Masuk ke Aplikasi
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#132A1E]">Buat Akun Eco Briket Baru</h2>
                  <p className="mt-1 text-xs text-[#55635A]">
                    Daftarkan akun baru untuk pemesanan briket atau akses pengelolaan operasional.
                  </p>
                </div>

                {regError && (
                  <div role="alert" className="rounded-lg border border-[#FCA5A5] bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
                    {regError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#34423A]">Tipe Akun</label>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {[
                      { id: 'B2B' as AccountType, label: 'Mitra UMKM (B2B)', icon: Store },
                      { id: 'B2C' as AccountType, label: 'Rumah Tangga (B2C)', icon: User },
                      { id: 'admin' as AccountType, label: 'Admin Operasional', icon: ShieldCheck },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const active = regAccountType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRegAccountType(opt.id)}
                          className={`flex flex-col items-center gap-1 rounded-lg border p-2.5 text-center text-[11px] font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'border-[#1B4332] bg-[#1B4332]/10 text-[#132A1E]'
                              : 'border-[#DCD6C8] bg-[#FAF8F3] text-[#445249] hover:border-[#1B4332]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-name" className="block text-xs font-semibold text-[#34423A]">
                      Nama Lengkap
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Mis. Siti Aminah"
                      className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>

                  {regAccountType === 'B2B' ? (
                    <div>
                      <label htmlFor="reg-biz" className="block text-xs font-semibold text-[#34423A]">
                        Nama Warung / Usaha Kuliner
                      </label>
                      <input
                        id="reg-biz"
                        type="text"
                        value={regBusinessName}
                        onChange={(e) => setRegBusinessName(e.target.value)}
                        placeholder="Mis. Sate Klopo Bu Siti"
                        className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                      />
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#34423A]">
                        Nomor WhatsApp
                      </label>
                      <input
                        id="reg-phone"
                        type="text"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="0812-xxxx-xxxx"
                        className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-addr" className="block text-xs font-semibold text-[#34423A]">
                    Alamat di Surabaya / Jawa Timur
                  </label>
                  <input
                    id="reg-addr"
                    type="text"
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-semibold text-[#34423A]">
                      Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="email@usaha.id"
                      className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-pass" className="block text-xs font-semibold text-[#34423A]">
                      Kata Sandi
                    </label>
                    <input
                      id="reg-pass"
                      type="password"
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Minimal 3 karakter"
                      className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-[#FAF8F3] cursor-pointer transition-colors hover:bg-[#132A1E]"
                >
                  <UserPlus className="h-4 w-4" />
                  Daftar &amp; Masuk Sekarang
                </button>
              </form>
            )}
          </div>

          {/* 1-Click Demo Presets for Classroom Presentation */}
          <div className="mt-6 border-t border-[#ECE8DF] pt-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#132A1E]">Akses Cepat Akun Demo (1-Klik untuk Presentasi)</p>
              <span className="font-mono text-[11px] text-[#55635A]">Sandi default: 123</span>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {users.slice(0, 3).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onLogin(u)}
                  className="flex flex-col items-start rounded-lg border border-[#DCD6C8] bg-[#FAF8F3] px-3 py-2 text-left cursor-pointer transition-colors hover:border-[#1B4332] hover:bg-white"
                >
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-[#1B4332]">
                    <Flame className="h-3 w-3 text-[#D97706]" />
                    {u.accountType === 'admin' ? 'Admin Operasional' : `Pelanggan ${u.accountType}`}
                  </span>
                  <span className="mt-0.5 truncate w-full text-xs font-bold text-[#132A1E]">{u.name}</span>
                  <span className="truncate w-full font-mono text-[10px] text-[#55635A]">{u.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
