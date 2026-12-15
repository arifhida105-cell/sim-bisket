import React, { useState } from 'react';
import { LogOut, Menu, RotateCcw, X } from 'lucide-react';
import { AppRole, UserAccount } from '../types/simBriket';

interface TopNavProps {
  role: AppRole;
  currentUser: UserAccount;
  onRoleChange: (role: AppRole) => void;
  onLogout: () => void;
  onNavigateSection: (sectionId: string) => void;
  onPrimaryAction: () => void;
  isCornLow: boolean;
  cornStockKg: number;
  activeOrdersCount: number;
  pendingComplaintsCount: number;
  onResetDemo: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  role,
  currentUser,
  onRoleChange,
  onLogout,
  onNavigateSection,
  onPrimaryAction,
  isCornLow,
  cornStockKg,
  activeOrdersCount,
  pendingComplaintsCount,
  onResetDemo,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const navItems =
    role === 'customer'
      ? [
          { id: 'keunggulan', label: 'Keunggulan' },
          { id: 'katalog-kalkulator', label: 'Katalog & Harga' },
          { id: 'pelacakan', label: 'Pelacakan' },
          { id: 'riwayat', label: 'Riwayat' },
        ]
      : [
          { id: 'admin-kpi', label: 'Ringkasan KPI' },
          { id: 'admin-inventory', label: 'Persediaan' },
          { id: 'admin-produksi', label: 'Produksi Batch' },
          { id: 'admin-pesanan', label: 'Pesanan & Keluhan' },
        ];

  const handleNavClick = (id: string) => {
    onNavigateSection(id);
    setMobileMenuOpen(false);
  };

  const handleConfirmReset = () => {
    onResetDemo();
    setConfirmReset(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E5E1D8] bg-[#FAF8F3]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-display text-lg font-bold tracking-tight text-[#132A1E] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] rounded"
          >
            SIM-Briket
          </button>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#445249]"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className="whitespace-nowrap shrink-0 cursor-pointer py-1 transition-colors duration-150 hover:text-[#132A1E] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] rounded"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onPrimaryAction}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-[#FAF8F3] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:bg-[#132A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] focus-visible:ring-offset-2"
            >
              {role === 'customer' ? 'Pesan Briket' : 'Catat Batch Baru'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E1D8] bg-white text-[#132A1E] md:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E5E1D8] bg-[#FAF8F3] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#17231C] hover:bg-[#EFECE3] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  onPrimaryAction();
                  setMobileMenuOpen(false);
                }}
                className="mt-1 w-full rounded-lg bg-[#1B4332] px-4 py-2.5 text-center text-sm font-semibold text-[#FAF8F3] cursor-pointer"
              >
                {role === 'customer' ? 'Pesan Briket' : 'Catat Batch Baru'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Workspace Mode & Demo Toolbar */}
      <div className="border-b border-[#E5E1D8] bg-[#F2EFE6]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Pilih Peran Demo"
              className="inline-flex items-center rounded-lg border border-[#DCD6C8] bg-[#E8E3D6] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={role === 'customer'}
                onClick={() => onRoleChange('customer')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ${
                  role === 'customer'
                    ? 'bg-[#1B4332] text-[#FAF8F3] shadow-xs'
                    : 'text-[#3D4B42] hover:text-[#132A1E]'
                }`}
              >
                Portal Pelanggan (B2B & B2C)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={role === 'admin'}
                onClick={() => onRoleChange('admin')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ${
                  role === 'admin'
                    ? 'bg-[#1B4332] text-[#FAF8F3] shadow-xs'
                    : 'text-[#3D4B42] hover:text-[#132A1E]'
                }`}
              >
                Dashboard Admin & Operasional
              </button>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs text-[#4C5B51]">
              <span>Eco Briket Surabaya</span>
              <span aria-hidden="true">·</span>
              <span className={isCornLow ? 'font-semibold text-[#B45309]' : 'font-medium text-[#1B4332]'}>
                {isCornLow
                  ? `Formulasi Dinamis: 100% Kelapa (Bonggol jagung ${cornStockKg} kg)`
                  : 'Formulasi Aktif: 70% Kelapa + 30% Bonggol Jagung'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {activeOrdersCount} pesanan aktif · {pendingComplaintsCount} keluhan terbuka
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden sm:inline-block text-xs text-[#4C5B51] mr-1">
              Akun: <strong className="text-[#132A1E]">{currentUser.name}</strong> ({currentUser.accountType})
            </span>

            {confirmReset ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#92400E]">Kembalikan data awal demo?</span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="rounded-md bg-[#B45309] px-2.5 py-1 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#92400E]"
                >
                  Ya, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-md border border-[#D4CEC0] bg-white px-2.5 py-1 text-xs font-medium text-[#3D4B42] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#FAF8F3]"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4CEC0] bg-white px-3 py-1.5 text-xs font-medium text-[#34423A] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:border-[#1B4332] hover:text-[#132A1E]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4CEC0] bg-white px-3 py-1.5 text-xs font-medium text-[#991B1B] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:border-[#991B1B] hover:bg-[#FEE2E2]/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
