import React, { useState, useEffect, useCallback } from 'react';
import { ParticipantProfile, CategoryId, MainTabType, AuctionRoundConfig } from './types';
import { api, RankingsResponse } from './services/api';
import { firestoreSync } from './services/firestoreSync';
import { Navbar } from './components/Navbar';
import { CategoryTabs } from './components/CategoryTabs';
import { Leaderboard } from './components/Leaderboard';
import { BottomNav } from './components/BottomNav';
import { BidModal } from './components/BidModal';
import { ProfileModal } from './components/ProfileModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AdminPageView } from './components/AdminPageView';
import { MyBidsView } from './components/MyBidsView';
import { ExploreView } from './components/ExploreView';
import { FavoritesView } from './components/FavoritesView';
import { UserProfileView } from './components/UserProfileView';
import { ViralShareModal } from './components/ViralShareModal';
import { SearchModal } from './components/SearchModal';
import { HowItWorksModal } from './components/HowItWorksModal';
import { TermsModal } from './components/TermsModal';
import { TermsView } from './components/TermsView';
import { HallOfFameView } from './components/HallOfFameView';
import { ContactModal } from './components/ContactModal';
import { AuthModal } from './components/AuthModal';
import { sounds } from './utils/audio';
import { getClientUserId, getUserPlacedBidIds } from './utils/helpers';
import { Crown, Sparkles, RefreshCw, AlertTriangle, ShieldCheck, Info, X, Copy, Check, KeyRound } from 'lucide-react';
import { useAuth } from './context/AuthContext';

function AuthNotificationBanner() {
  const { isAuthenticating, authError, unauthorizedDomain, clearAuthError, signInAsOwnerDemo } = useAuth();
  const [copied, setCopied] = useState(false);

  if (isAuthenticating) {
    return (
      <div className="rounded-2xl border border-blue-500/30 bg-blue-950/60 p-3.5 flex items-center justify-between gap-3 text-sm text-blue-200 backdrop-blur-md animate-pulse">
        <div className="flex items-center gap-2.5">
          <RefreshCw className="h-4 w-4 animate-spin text-blue-400" />
          <span>Conectando con Google... Si se abre una pestaña, por favor selecciona tu cuenta.</span>
        </div>
      </div>
    );
  }

  if (authError) {
    const handleCopyDomain = () => {
      const domain = unauthorizedDomain || window.location.hostname;
      navigator.clipboard.writeText(domain);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    };

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#161208]/95 p-4 text-xs sm:text-sm text-amber-200 backdrop-blur-md shadow-xl space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-white text-sm">Configuración de Dominio en Firebase</div>
              <p className="text-xs text-amber-200/90 mt-1 leading-relaxed">
                {authError}
              </p>
            </div>
          </div>
          <button
            onClick={clearAuthError}
            className="rounded-lg p-1 text-amber-400/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {unauthorizedDomain && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={handleCopyDomain}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-all cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? '¡Dominio copiado!' : `Copiar dominio: ${unauthorizedDomain}`}</span>
            </button>

            <button
              onClick={signInAsOwnerDemo}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-all shadow-md cursor-pointer ml-auto"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Acceder como Propietario (Modo Seguro)</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return null;
}

const LIKES_KEY = 'toprd_likes_v2';

export default function App() {
  const { currentUser, isAdmin } = useAuth();

  // Check URL routes (/admin, /terminos, /hall-de-la-fama)
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    return window.location.pathname;
  });

  // Navigation & Tabs
  const [currentMainTab, setCurrentMainTab] = useState<MainTabType>('ranking');
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [userBidsCount, setUserBidsCount] = useState<number>(0);

  // Server Data
  const [rankingsData, setRankingsData] = useState<RankingsResponse>(() => ({
    success: true,
    category: 'all',
    totalCount: 0,
    highestBid: 0,
    minNextBid: 100,
    round: {
      roundId: 'round-current',
      title: 'Subasta de Visibilidad Semanal — Ronda #103',
      category: 'all',
      endsAt: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
      isActive: true,
      minIncrementDop: 100,
    },
    rankings: [],
  }));
  const [allProfiles, setAllProfiles] = useState<ParticipantProfile[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);
  const [targetProfileForBid, setTargetProfileForBid] = useState<ParticipantProfile | null>(null);
  const [selectedProfileForView, setSelectedProfileForView] = useState<ParticipantProfile | null>(null);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [shareData, setShareData] = useState<{ profile: ParticipantProfile | null; rank: number; isOpen: boolean }>({
    profile: null,
    rank: 1,
    isOpen: false,
  });

  // User Local Favorites/Likes
  const [likedIds, setLikedIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(LIKES_KEY);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  // Handle URL changes & popstate
  useEffect(() => {
    const handlePopState = () => {
      setCurrentRoute(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentRoute(path);
  };

  // Save likes
  useEffect(() => {
    try {
      localStorage.setItem(LIKES_KEY, JSON.stringify(Array.from(likedIds)));
    } catch {
      // ignore
    }
  }, [likedIds]);

  // Fetch rankings from server with seamless real-time syncing
  const loadRankings = useCallback(async (cat: CategoryId = activeCategory, silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const data = await api.getRankings(cat);
      setRankingsData(data);
      if (cat === 'all') {
        setAllProfiles(data.rankings || []);
      }
    } catch (err: any) {
      if (!silent) {
        console.warn('Rankings sync notice:', err);
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [activeCategory]);

  // Real-time Firestore Profile Subscription (Instantly updates for all users, incognito & cross-device)
  useEffect(() => {
    const unsub = firestoreSync.subscribeProfiles((liveProfiles) => {
      const validProfiles = Array.isArray(liveProfiles) ? liveProfiles : [];
      setAllProfiles(validProfiles);
      let filtered = activeCategory === 'all' ? validProfiles : validProfiles.filter((p) => p.category === activeCategory);
      filtered = filtered.filter((p) => (p.current_bid_dop || 0) > 0);
      filtered.sort((a, b) => (b.current_bid_dop || 0) - (a.current_bid_dop || 0));
      filtered = filtered.map((p, idx) => ({ ...p, position: idx + 1 }));

      const highestBid = filtered.length > 0 ? (filtered[0].current_bid_dop || 0) : 0;
      const minNextBid = highestBid > 0 ? highestBid + 100 : 100;

      setRankingsData({
        success: true,
        category: activeCategory,
        totalCount: filtered.length,
        highestBid,
        minNextBid,
        round: {
          roundId: 'round-current',
          title: 'Subasta de Visibilidad Semanal — Ronda #103',
          category: activeCategory,
          endsAt: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
          isActive: true,
          minIncrementDop: 100,
        },
        rankings: filtered,
      });
      setLoading(false);
    });

    return () => unsub();
  }, [activeCategory]);

  useEffect(() => {
    // Initial fetch on mount or category switch
    loadRankings(activeCategory, false);

    // Fallback polling every 5 seconds to sync global database bids live
    const interval = setInterval(() => {
      loadRankings(activeCategory, true);
    }, 5000);

    return () => clearInterval(interval);
  }, [activeCategory, loadRankings]);

  // Fetch all profiles on mount to populate existing list in bid modal
  useEffect(() => {
    api.getRankings('all')
      .then((res) => setAllProfiles(res.rankings || []))
      .catch(console.error);
  }, []);

  // Fetch real count of user's bids (Only for logged-in user)
  const loadUserBidsCount = useCallback(() => {
    if (!currentUser) {
      setUserBidsCount(0);
      return;
    }

    const userId = currentUser.uid || currentUser.email || '';
    if (!userId) {
      setUserBidsCount(0);
      return;
    }

    api.getUserBids(userId, [])
      .then((res) => {
        setUserBidsCount((res.bids || []).length);
      })
      .catch(() => {
        setUserBidsCount(0);
      });
  }, [currentUser]);

  useEffect(() => {
    loadUserBidsCount();
  }, [loadUserBidsCount]);

  const handleToggleLike = (profileId: string) => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(profileId)) {
        next.delete(profileId);
      } else {
        next.add(profileId);
      }
      return next;
    });
  };

  const handleOpenBidModal = (profile?: ParticipantProfile) => {
    setTargetProfileForBid(profile || null);
    setIsBidModalOpen(true);
  };

  const handleShareProfile = (profile: ParticipantProfile, rank: number) => {
    setShareData({
      profile,
      rank,
      isOpen: true,
    });
  };

  const handleBidPlaced = (bidResult: any) => {
    loadRankings(activeCategory);
    loadUserBidsCount();
    // Switch to ranking view to see effect or my bids
    if (bidResult.isInstant) {
      setCurrentMainTab('ranking');
    } else {
      setCurrentMainTab('mis_pujas');
    }
  };

  // If in dedicated /admin route
  if (currentRoute.startsWith('/admin')) {
    return (
      <AdminPageView
        onBackToApp={() => {
          navigateTo('/');
          loadRankings(activeCategory);
        }}
      />
    );
  }

  // If in dedicated /terminos route
  if (currentRoute.startsWith('/terminos')) {
    return (
      <TermsView
        onBack={() => navigateTo('/')}
        onOpenBidModal={() => {
          navigateTo('/');
          handleOpenBidModal();
        }}
      />
    );
  }

  // If in dedicated /hall-de-la-fama route
  if (currentRoute.startsWith('/hall-de-la-fama')) {
    return (
      <HallOfFameView
        onBack={() => navigateTo('/')}
        onSelectProfile={(profileId) => {
          const found = allProfiles.find(p => p.id === profileId);
          if (found) {
            setSelectedProfileForView(found);
          }
        }}
      />
    );
  }

  const currentRankings = rankingsData?.rankings || [];
  const roundConfig: AuctionRoundConfig = rankingsData?.round || {
    id: 'round-default',
    title: 'Ronda Semanal',
    startsAt: new Date().toISOString(),
    endsAt: new Date(Date.now() + 1000 * 60 * 60 * 18).toISOString(),
    minIncrementDop: 100,
    isActive: true,
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col selection:bg-amber-400 selection:text-slate-950 relative overflow-x-hidden font-sans pb-32 sm:pb-36">
      
      {/* Background Ambient Glow (Frosted Glass luxury atmosphere) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 left-1/4 h-[550px] w-[550px] rounded-full bg-blue-600/10 blur-[140px]" />
        <div className="absolute top-1/3 -right-40 h-[600px] w-[600px] rounded-full bg-amber-500/10 blur-[150px]" />
        <div className="absolute bottom-10 -left-40 h-[500px] w-[500px] rounded-full bg-emerald-600/10 blur-[140px]" />
        {/* Fine background dot texture */}
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:24px_24px] opacity-50" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        
        {/* Top Navigation Bar with Double Clean Navigation (Drawer + Quick Actions) */}
        <Navbar
          onOpenBidModal={() => handleOpenBidModal()}
          onOpenAdminPanel={() => navigateTo('/admin')}
          onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
          onOpenSearch={() => setIsSearchModalOpen(true)}
          onOpenTerms={() => navigateTo('/terminos')}
          onOpenContact={() => setIsContactOpen(true)}
          onOpenHallOfFame={() => navigateTo('/hall-de-la-fama')}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          isAdminMode={isAdminMode}
          onToggleAdminMode={() => setIsAdminMode(!isAdminMode)}
          unreadNotificationsCount={3}
        />

        {/* Main Content Area */}
        <main className="flex-1 mx-auto w-full max-w-4xl px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">

          {/* Auth State / Error Banner */}
          {/* @ts-ignore */}
          <AuthNotificationBanner />
          
          {/* TAB: RANKING (The central view matching user's reference mockup) */}
          {currentMainTab === 'ranking' && (
            <div className="space-y-5">
              
              {/* Category Pills (Horizontal Scrollable Tabs matching screenshot) */}
              <CategoryTabs
                activeCategory={activeCategory}
                onSelectCategory={setActiveCategory}
              />

              {/* Admin Mode Bar Banner if active (SOLO si es administrador) */}
              {isAdmin && isAdminMode && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-950/40 p-3.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-amber-300 font-bold">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Modo Administrador Activo: Puedes auditar comprobantes y verificar transferencias bancarias.</span>
                  </div>
                  <button
                    onClick={() => navigateTo('/admin')}
                    className="rounded-xl bg-amber-400 px-3 py-1.5 font-bold text-slate-950 hover:bg-amber-300 transition-colors shrink-0 cursor-pointer"
                  >
                    Abrir Panel /admin
                  </button>
                </div>
              )}

              {/* Error Display */}
              {error && (
                <div className="rounded-2xl border border-red-500/40 bg-red-950/40 p-4 text-center text-xs text-red-300 flex items-center justify-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-400" />
                  <span>{error}</span>
                  <button
                    onClick={() => loadRankings(activeCategory)}
                    className="underline font-bold ml-2 text-white cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              )}

              {/* Loading State or Leaderboard */}
              {loading && !rankingsData ? (
                <div className="p-16 text-center text-slate-500 space-y-2">
                  <RefreshCw className="mx-auto h-8 w-8 animate-spin text-amber-400" />
                  <p className="text-xs">Cargando rankings autoritativos del servidor...</p>
                </div>
              ) : (
                <Leaderboard
                  rankings={currentRankings}
                  activeCategory={activeCategory}
                  roundConfig={roundConfig}
                  minNextBid={rankingsData?.minNextBid || 100}
                  onOpenBidModal={handleOpenBidModal}
                  onSelectProfile={(p) => setSelectedProfileForView(p)}
                  onShareProfile={handleShareProfile}
                  likedIds={likedIds}
                  onToggleLike={handleToggleLike}
                  onOpenHallOfFame={() => navigateTo('/hall-de-la-fama')}
                  onOpenTerms={() => navigateTo('/terminos')}
                />
              )}

            </div>
          )}

          {/* TAB: EXPLORAR */}
          {currentMainTab === 'explorar' && (
            <ExploreView
              profiles={allProfiles}
              onSelectProfile={(p) => setSelectedProfileForView(p)}
              onOpenBidModal={handleOpenBidModal}
            />
          )}

          {/* TAB: MIS PUJAS */}
          {currentMainTab === 'mis_pujas' && (
            <MyBidsView
              onOpenBidModal={() => handleOpenBidModal()}
              onSelectProfile={(p) => setSelectedProfileForView(p)}
              allProfiles={allProfiles}
            />
          )}

          {/* TAB: FAVORITOS */}
          {currentMainTab === 'favoritos' && (
            <FavoritesView
              favoriteIds={likedIds}
              allProfiles={allProfiles}
              onSelectProfile={(p) => setSelectedProfileForView(p)}
              onOpenBidModal={handleOpenBidModal}
              onRemoveFavorite={handleToggleLike}
            />
          )}

          {/* TAB: PERFIL */}
          {currentMainTab === 'perfil' && (
            <UserProfileView
              onOpenBidModal={() => handleOpenBidModal()}
              onOpenAdminPanel={() => navigateTo('/admin')}
              onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              myBidsCount={userBidsCount}
            />
          )}

        </main>

        {/* Bottom Navigation Bar with high z-index floating button */}
        <BottomNav
          activeTab={currentMainTab}
          onSelectTab={setCurrentMainTab}
          onOpenBidModal={() => handleOpenBidModal()}
          myBidsCount={userBidsCount}
          favoritesCount={likedIds.size}
        />

        {/* MODAL: Nueva Puja de Visibilidad */}
        <BidModal
          isOpen={isBidModalOpen}
          onClose={() => setIsBidModalOpen(false)}
          initialCategory={activeCategory}
          targetProfile={targetProfileForBid}
          currentTopBidDop={rankingsData?.highestBid ?? 0}
          allProfiles={allProfiles}
          onBidPlacedSuccessfully={handleBidPlaced}
        />

        {/* MODAL: Detalle de Perfil del Participante */}
        <ProfileModal
          isOpen={!!selectedProfileForView}
          onClose={() => setSelectedProfileForView(null)}
          profile={selectedProfileForView}
          onOpenBidModal={(p) => handleOpenBidModal(p)}
        />

        {/* MODAL: Panel Administrativo */}
        <AdminPanelModal
          isOpen={isAdminPanelOpen}
          onClose={() => setIsAdminPanelOpen(false)}
          onDataUpdated={() => loadRankings(activeCategory)}
        />

        {/* MODAL: Tarjeta Viral */}
        <ViralShareModal
          isOpen={shareData.isOpen}
          onClose={() => setShareData(prev => ({ ...prev, isOpen: false }))}
          profile={shareData.profile}
          rank={shareData.rank}
        />

        {/* MODAL: Búsqueda Rápida */}
        <SearchModal
          isOpen={isSearchModalOpen}
          onClose={() => setIsSearchModalOpen(false)}
          profiles={allProfiles}
          onSelectProfile={(p) => setSelectedProfileForView(p)}
        />

        {/* MODAL: ¿Cómo Funciona? */}
        <HowItWorksModal
          isOpen={isHowItWorksOpen}
          onClose={() => setIsHowItWorksOpen(false)}
          onOpenBidModal={() => handleOpenBidModal()}
        />

        {/* MODAL: Términos y Condiciones */}
        <TermsModal
          isOpen={isTermsOpen}
          onClose={() => setIsTermsOpen(false)}
        />

        {/* MODAL: Contacto y Soporte */}
        <ContactModal
          isOpen={isContactOpen}
          onClose={() => setIsContactOpen(false)}
        />

        {/* MODAL: Autenticación e Inicio de Sesión */}
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
        />

      </div>
    </div>
  );
}
