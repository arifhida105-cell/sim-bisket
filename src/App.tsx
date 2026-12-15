import React, { useEffect, useState } from 'react';
import { AdminDashboard, AdminTab } from './components/AdminDashboard';
import { AuthPortal } from './components/AuthPortal';
import { CustomerPortal } from './components/CustomerPortal';
import { TopNav } from './components/TopNav';
import { createInitialState } from './data/initialState';
import {
  AppRole,
  ComplaintStatus,
  OrderRecord,
  OrderStatus,
  ProductionBatch,
  SimBriketState,
  UserAccount,
} from './types/simBriket';

const STORAGE_KEY = 'sim_briket_eco_surabaya_v1';

function loadInitialState(): SimBriketState {
  const defaults = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SimBriketState>;
      if (parsed && Array.isArray(parsed.orders) && Array.isArray(parsed.rawMaterials)) {
        return {
          ...defaults,
          ...parsed,
          users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : defaults.users,
          currentUserId: typeof parsed.currentUserId === 'string' ? parsed.currentUserId : null,
        };
      }
    }
  } catch {
    // Fallback to clean demo state if storage unavailable or corrupted
  }
  return defaults;
}

function formatNowStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export default function App() {
  const [state, setState] = useState<SimBriketState>(() => loadInitialState());
  const currentUser = state.users.find((u) => u.id === state.currentUserId) ?? null;

  const [role, setRole] = useState<AppRole>(() =>
    currentUser?.accountType === 'admin' ? 'admin' : 'customer'
  );
  const [adminTab, setAdminTab] = useState<AdminTab>('semua');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [state]);

  const handleLogin = (user: UserAccount) => {
    const hasOrdersForBusiness = state.orders.some((o) => o.businessName === user.businessName);
    setState((prev) => ({
      ...prev,
      currentUserId: user.id,
      activeCustomerName:
        user.accountType === 'admin' || !hasOrdersForBusiness ? 'Semua Pelanggan' : user.businessName,
    }));
    setRole(user.accountType === 'admin' ? 'admin' : 'customer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRegister = (payload: Omit<UserAccount, 'id'>): UserAccount => {
    const newUser: UserAccount = {
      ...payload,
      id: `USR-${Date.now().toString().slice(-5)}`,
    };
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
    }));
    return newUser;
  };

  const handleLogout = () => {
    setState((prev) => ({
      ...prev,
      currentUserId: null,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cornMaterial = state.rawMaterials.find((m) => m.id === 'jagung');
  const cornStockKg = cornMaterial?.stockKg ?? 0;
  const isCornLow = cornStockKg < (cornMaterial?.minStockKg ?? 60);

  const activeOrdersCount = state.orders.filter((o) => o.status !== 'Selesai').length;
  const pendingComplaintsCount = state.complaints.filter((c) => c.status !== 'Selesai').length;

  const handleNavigateSection = (sectionId: string) => {
    if (role === 'admin') {
      setAdminTab('semua');
    }
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 20);
  };

  const handlePrimaryAction = () => {
    if (role === 'customer') {
      handleNavigateSection('kalkulator-form');
    } else {
      handleNavigateSection('admin-produksi');
    }
  };

  const handleResetDemo = () => {
    const fresh = createInitialState();
    // Keep user logged in as the same role if currently signed in
    const keepUserId = state.currentUserId && fresh.users.some((u) => u.id === state.currentUserId)
      ? state.currentUserId
      : fresh.users[0].id;
    const nextState: SimBriketState = {
      ...fresh,
      currentUserId: currentUser ? keepUserId : null,
    };
    setState(nextState);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore
    }
  };

  const handlePlaceOrder = (
    draft: Omit<OrderRecord, 'id' | 'createdAt' | 'status' | 'trackingNumber' | 'estimatedArrival'>
  ): OrderRecord => {
    const newOrder: OrderRecord = {
      ...draft,
      id: `ORD-SBY-${Math.floor(2605 + state.orders.length)}`,
      createdAt: formatNowStamp(),
      status: 'Diproses',
      trackingNumber: 'Menunggu serah kurir',
      estimatedArrival: 'Estimasi 1 hari kerja (Surabaya & Sekitarnya)',
    };

    setState((prev) => {
      const targetFgId = `fg-${draft.productId}-${draft.packagingSizeKg}`;
      const updatedFinishedGoods = prev.finishedGoods.map((fg) =>
        fg.id === targetFgId ? { ...fg, stockKg: Math.max(0, fg.stockKg - draft.totalKg) } : fg
      );
      return {
        ...prev,
        orders: [newOrder, ...prev.orders],
        finishedGoods: updatedFinishedGoods,
        activeCustomerName: draft.businessName,
      };
    });

    return newOrder;
  };

  const handleQuickReorder = (sourceOrder: OrderRecord): OrderRecord => {
    return handlePlaceOrder({
      customerName: sourceOrder.customerName,
      businessName: sourceOrder.businessName,
      segment: sourceOrder.segment,
      address: sourceOrder.address,
      phone: sourceOrder.phone,
      productId: sourceOrder.productId,
      productName: sourceOrder.productName,
      packagingSizeKg: sourceOrder.packagingSizeKg,
      totalKg: sourceOrder.totalKg,
      isMonthlySubscription: sourceOrder.isMonthlySubscription,
      promoCodeUsed: sourceOrder.promoCodeUsed,
      subtotal: sourceOrder.subtotal,
      totalDiscount: sourceOrder.totalDiscount,
      totalAmount: sourceOrder.totalAmount,
      notes: `Re-order otomatis dari ${sourceOrder.id}`,
    });
  };

  const handleAdjustRawMaterial = (id: 'kelapa' | 'jagung' | 'tapioka', deltaKg: number) => {
    setState((prev) => ({
      ...prev,
      rawMaterials: prev.rawMaterials.map((item) =>
        item.id === id ? { ...item, stockKg: Math.max(0, item.stockKg + deltaKg) } : item
      ),
    }));
  };

  const handleAdjustFinishedGood = (id: string, deltaKg: number) => {
    setState((prev) => ({
      ...prev,
      finishedGoods: prev.finishedGoods.map((item) =>
        item.id === id ? { ...item, stockKg: Math.max(0, item.stockKg + deltaKg) } : item
      ),
    }));
  };

  const handleRecordBatch = (batchDraft: Omit<ProductionBatch, 'id'>) => {
    const newBatch: ProductionBatch = {
      ...batchDraft,
      id: `BATCH-2612-${String(state.batches.length + 1).padStart(2, '0')}`,
    };

    setState((prev) => {
      const updatedRaw = prev.rawMaterials.map((m) => {
        if (m.id === 'kelapa') return { ...m, stockKg: Math.max(0, m.stockKg - batchDraft.rawUsedKelapaKg) };
        if (m.id === 'jagung') return { ...m, stockKg: Math.max(0, m.stockKg - batchDraft.rawUsedJagungKg) };
        if (m.id === 'tapioka') return { ...m, stockKg: Math.max(0, m.stockKg - batchDraft.rawUsedTapiokaKg) };
        return m;
      });

      const targetFgId = `fg-${batchDraft.targetProductId}-${batchDraft.targetPackagingKg}`;
      const updatedFg = prev.finishedGoods.map((fg) =>
        fg.id === targetFgId ? { ...fg, stockKg: fg.stockKg + batchDraft.outputKg } : fg
      );

      return {
        ...prev,
        batches: [newBatch, ...prev.batches],
        rawMaterials: updatedRaw,
        finishedGoods: updatedFg,
      };
    });
  };

  const handleUpdateOrderStatus = (
    orderId: string,
    status: OrderStatus,
    trackingNumber?: string,
    estimatedArrival?: string
  ) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        return {
          ...o,
          status,
          trackingNumber: trackingNumber ?? o.trackingNumber,
          estimatedArrival:
            status === 'Selesai'
              ? `Diterima (${formatNowStamp()})`
              : estimatedArrival ?? o.estimatedArrival,
        };
      }),
    }));
  };

  const handleAddComplaint = (payload: {
    orderId: string;
    customerName: string;
    category: string;
    message: string;
  }) => {
    setState((prev) => ({
      ...prev,
      complaints: [
        {
          id: `KLP-${206 + prev.complaints.length}`,
          orderId: payload.orderId,
          customerName: payload.customerName,
          category: payload.category,
          message: payload.message,
          createdAt: formatNowStamp(),
          responseTarget: '< 24 jam',
          status: 'Menunggu Respon',
        },
        ...prev.complaints,
      ],
    }));
  };

  const handleUpdateComplaint = (complaintId: string, status: ComplaintStatus, adminReply?: string) => {
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              status,
              adminReply: adminReply ?? c.adminReply,
              repliedAt: formatNowStamp(),
            }
          : c
      ),
    }));
  };

  if (!currentUser) {
    return (
      <AuthPortal
        users={state.users}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#17231C]">
      <TopNav
        role={role}
        currentUser={currentUser}
        onRoleChange={(nextRole) => {
          setRole(nextRole);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogout={handleLogout}
        onNavigateSection={handleNavigateSection}
        onPrimaryAction={handlePrimaryAction}
        isCornLow={isCornLow}
        cornStockKg={cornStockKg}
        activeOrdersCount={activeOrdersCount}
        pendingComplaintsCount={pendingComplaintsCount}
        onResetDemo={handleResetDemo}
      />

      {role === 'customer' ? (
        <CustomerPortal
          key={currentUser.id}
          state={state}
          currentUser={currentUser}
          onPlaceOrder={handlePlaceOrder}
          onQuickReorder={handleQuickReorder}
          onSubmitComplaint={handleAddComplaint}
          onSelectCustomerFilter={(name) => setState((prev) => ({ ...prev, activeCustomerName: name }))}
        />
      ) : (
        <AdminDashboard
          state={state}
          activeTab={adminTab}
          onTabChange={setAdminTab}
          onAdjustRawMaterial={handleAdjustRawMaterial}
          onAdjustFinishedGood={handleAdjustFinishedGood}
          onRecordBatch={handleRecordBatch}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onAddComplaint={handleAddComplaint}
          onUpdateComplaint={handleUpdateComplaint}
        />
      )}

      <footer className="mt-16 border-t border-[#E5E1D8] bg-[#F2EFE6]">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-4 px-4 py-8 text-xs text-[#526056] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-sm font-bold text-[#132A1E]">
              Eco Briket — Green Energy for Culinary
            </p>
            <p className="mt-1">
              Workshop &amp; Distribusi: Rungkut Industri, Surabaya, Jawa Timur · Briket Hibrida Kelapa &amp; Bonggol
              Jagung
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setRole('customer');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-medium text-[#132A1E] hover:underline cursor-pointer"
            >
              Portal Pelanggan
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-medium text-[#132A1E] hover:underline cursor-pointer"
            >
              Dashboard Admin
            </button>
            <span className="font-mono text-[#66746B]">SIM-Briket · Surabaya</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
