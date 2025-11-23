
import React, { useState, useEffect, useRef } from 'react';

// Data and Types
import { Dish, User, CartItem, Order, Box, Settings, initialSettings, Review } from './components/data';
import { getDishes, saveDishes, getOrders, saveOrders, createOrder, getBoxes, saveBoxes, getSettings, saveSettings, authSignIn, authSignOut, authGetUser, authUpdateUser } from './components/db';
import { supabase } from './components/supabaseClient';

// Client Pages
import ClientHomePage from './components/ClientHomePage';
import ClientMenuPage from './components/ClientMenuPage';
import ClientCartPage from './components/ClientCartPage';
import ClientCateringPage from './components/ClientCateringPage';
import ClientBoxesPage from './components/ClientBoxesPage';
import ClientOrdersPage from './components/ClientOrdersPage';
import ClientAccountPage from './components/ClientAccountPage';
import ClientContactPage from './components/ClientContactPage';

// Admin Pages
import AdminDashboardPage from './components/AdminDashboardPage';
import AdminDishesPage from './components/AdminDishesPage';
import AdminOrdersPage from './components/AdminOrdersPage';
import AdminCateringPage from './components/AdminCateringPage';
import AdminBoxesPage from './components/AdminBoxesPage';
import AdminAccountPage from './components/AdminAccountPage';
import AdminContactPage from './components/AdminContactPage';
import AdminSettingsPage from './components/AdminSettingsPage';
import AdminMarketingPage from './components/AdminMarketingPage';
import AdminAiAssistant from './components/AdminAiAssistant';

// Layouts & Components
import ClientBottomNav from './components/ClientBottomNav';
import AdminLayout from './components/AdminLayout';
import ClientHeader from './components/Header';
import Notification from './components/Notification';
import ClientAiChat from './components/ClientAiChat';


export type Page = 
  | 'home' | 'menu' | 'cart' | 'traiteur' | 'boxs' | 'commande' | 'compte' | 'contact'
  | 'admin-dashboard' | 'admin-plats' | 'admin-panier' | 'admin-traiteur' | 'admin-boxs' 
  | 'admin-commandes' | 'admin-compte' | 'admin-contact' | 'admin-parametres'
  | 'admin-marketing' | 'admin-ai';

export type NotificationType = {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
};

// Composant Bouton Retour en Haut
const ScrollToTopButton = () => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const toggleVisibility = () => {
            if (window.scrollY > 300) {
                setIsVisible(true);
            } else {
                setIsVisible(false);
            }
        };
        window.addEventListener('scroll', toggleVisibility);
        return () => window.removeEventListener('scroll', toggleVisibility);
    }, []);

    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    };

    return (
        <button
            onClick={scrollToTop}
            className={`fixed bottom-24 left-6 z-40 p-3 rounded-full bg-stone-800 text-white shadow-lg transition-all duration-300 transform hover:bg-stone-700 hover:-translate-y-1 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'
            }`}
            aria-label="Retour en haut"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
            </svg>
        </button>
    );
};


const App: React.FC = () => {
  const [page, setPage] = useState<Page>('home');
  const [isLoading, setIsLoading] = useState(true); 
  const [isAdmin, setIsAdmin] = useState(false);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [settings, setSettings] = useState<Settings>(initialSettings);
  const [notifications, setNotifications] = useState<NotificationType[]>([]);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
      audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
  }, []);

  const playNotificationSound = () => {
      if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(e => console.log("Audio play failed", e));
      }
  };

  // --- CHARGEMENT ROBUSTE ---
  useEffect(() => {
    // 1. Force l'affichage immédiat
    const forceLoad = setTimeout(() => {
        setIsLoading(false);
    }, 1000); 

    async function init() {
        try {
            // Chargement des données: Priorité ABSOLUE au LocalStorage via db.ts
            // getDishes dans db.ts est déjà configuré pour lire le local en premier si Supabase est instable
            // Mais on va double-vérifier ici
            
            const [dbDishes, dbOrders, dbBoxes, dbSettings] = await Promise.all([
                getDishes(),
                getOrders(),
                getBoxes(),
                getSettings()
            ]);
            
            setDishes(dbDishes || []);
            setOrders(dbOrders || []);
            setBoxes(dbBoxes || []);
            setSettings(dbSettings || initialSettings);
            
            // Gestion Utilisateur / Admin
            const user = await authGetUser();
            const localAdmin = localStorage.getItem('digitrestau_is_admin') === 'true';
            
            // FORCE LOAD AVATAR
            const forcedAvatar = localStorage.getItem('digitrestau_admin_avatar');

            if (user) {
                const isSupabaseAdmin = user.user_metadata?.isAdmin === true;
                setCurrentUser({
                    id: user.id,
                    name: user.user_metadata?.name || user.email?.split('@')[0] || 'Utilisateur',
                    email: user.email,
                    phone: user.user_metadata?.phone || '',
                    points: 120, 
                    avatarUrl: forcedAvatar || user.user_metadata?.avatarUrl || null, 
                    isAdmin: isSupabaseAdmin
                });
                if (user.email === 'admin@digitrestau.com' || localAdmin || isSupabaseAdmin) {
                    setIsAdmin(true);
                }
            } else if (localAdmin) {
                setIsAdmin(true);
                setCurrentUser({
                    id: 'admin-local',
                    name: 'Lawson Laure',
                    phone: '00000000',
                    email: 'admin@digitrestau.com',
                    points: 9999,
                    avatarUrl: forcedAvatar || null,
                    isAdmin: true
                });
            }

        } catch (e) {
            console.error("Erreur init:", e);
        } finally {
            clearTimeout(forceLoad);
            setIsLoading(false);
        }
    }
    
    init();
  }, []); // Run once

  // --- REALTIME ---
  useEffect(() => {
    if (!supabase) return;

    try {
        const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
             if (event === 'SIGNED_IN' && session?.user) {
                 // Handled in init
             } else if (event === 'SIGNED_OUT') {
                 setCurrentUser(null);
                 setIsAdmin(false);
                 setPage('home');
             }
        });

        const ordersSubscription = supabase
            .channel('realtime-orders')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, async (payload) => {
                const freshOrders = await getOrders();
                setOrders(freshOrders);
                if (payload.eventType === 'INSERT' && isAdmin) {
                    playNotificationSound();
                    showNotification('🔔 Nouvelle commande !', 'success');
                }
            })
            .subscribe();

        return () => {
            authListener?.subscription.unsubscribe();
            supabase?.removeChannel(ordersSubscription);
        };
    } catch (err) {
        console.warn("Realtime error ignored");
    }
  }, [isAdmin]); 

  // --- CART MANAGEMENT ---
  useEffect(() => {
    try {
        const savedCart = localStorage.getItem('digitrestau-cart');
        if (savedCart) setCart(JSON.parse(savedCart));
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem('digitrestau-cart', JSON.stringify(cart));
  }, [cart]);
  
  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const newNotification = { id: Date.now(), message, type };
    setNotifications(prev => [...prev, newNotification]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== newNotification.id));
    }, 4000);
  };

  const handleLogin = async (identifier: string, password: string) => {
      try {
          if (!supabase) {
               // Mode dégradé / local
               if (identifier === 'admin@digitrestau.com' && password === 'admin123') {
                  setIsAdmin(true);
                  localStorage.setItem('digitrestau_is_admin', 'true');
                  setPage('admin-dashboard');
                  setCurrentUser({ id: 'admin-local', name: 'Lawson Laure', phone: '0000', email: 'admin@local.com', points: 0, isAdmin: true });
                  showNotification('Mode Admin (Hors-Ligne) activé.', 'success');
                } else {
                    const dummyUser: User = { id: `u_${identifier}`, name: 'Client Local', phone: identifier, points: 50 };
                    setCurrentUser(dummyUser);
                    setPage('home');
                }
                return;
          }
          const { user } = await authSignIn(identifier, password);
          if (user) {
              setPage('home');
          }
      } catch (error: any) {
          showNotification('Erreur connexion.', 'error');
      }
  };
  
  const handleLogout = async () => {
      await authSignOut();
      setIsAdmin(false);
      localStorage.removeItem('digitrestau_is_admin');
      setCurrentUser(null);
      setPage('home');
  };

  const addToCart = (dish: Dish, quantity: number = 1, instructions: string = '') => {
    setCart(prevCart => {
        const existingItem = prevCart.find(item => item.id === dish.id);
        if (existingItem) {
            return prevCart.map(item => item.id === dish.id ? { ...item, quantity: item.quantity + quantity, specialInstructions: instructions } : item);
        }
        return [...prevCart, { ...dish, quantity, specialInstructions: instructions }];
    });
    showNotification(`Ajouté au panier !`, 'success');
  };

  const updateCartQuantity = (dishId: string, quantity: number) => {
    setCart(prevCart => {
        if (quantity <= 0) return prevCart.filter(item => item.id !== dishId);
        return prevCart.map(item => item.id === dishId ? { ...item, quantity } : item);
    });
  };
  
  const clearCart = () => setCart([]);
  
  const handleUpdateDishes = async (updatedDishes: Dish[], successMessage: string) => {
      setDishes(updatedDishes);
      await saveDishes(updatedDishes); 
      showNotification(successMessage, 'success');
  };
  
  const addOrder = async (newOrderData: any) => {
      const newOrder = { ...newOrderData, id: `DR-${Date.now().toString().slice(-6)}`, date: new Date().toISOString() };
      setOrders([newOrder, ...orders]);
      await createOrder(newOrder);
  };
  
  const addReview = async () => {};
  const editReview = async () => {};
  const deleteReview = async () => {};
  const handleUpdateOrders = async (o: Order[]) => { setOrders(o); await saveOrders(o); };
  const handleUpdateBoxes = async (b: Box[]) => { setBoxes(b); await saveBoxes(b); };
  const handleUpdateSettings = async (s: Settings) => { setSettings(s); await saveSettings(s); };


  if (isLoading) {
      return (
          <div className="h-screen w-full flex flex-col items-center justify-center bg-orange-50 text-stone-800">
              <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
      );
  }

  const renderClientPage = () => {
    switch (page) {
      case 'home': return <ClientHomePage setPage={setPage} dishes={dishes} />;
      case 'menu': return <ClientMenuPage dishes={dishes} addToCart={addToCart} currentUser={currentUser} addReview={addReview} editReview={editReview} deleteReview={deleteReview} />;
      case 'cart': return <ClientCartPage cart={cart} updateCartQuantity={updateCartQuantity} clearCart={clearCart} setPage={setPage} showNotification={showNotification} addOrder={addOrder} currentUser={currentUser} settings={settings} />;
      case 'traiteur': return <ClientCateringPage />;
      case 'boxs': return <ClientBoxesPage boxes={boxes}/>;
      case 'commande': return <ClientOrdersPage currentUser={currentUser} orders={orders} settings={settings} />;
      case 'compte': return <ClientAccountPage onLogin={handleLogin} onLogout={handleLogout} currentUser={currentUser} />;
      case 'contact': return <ClientContactPage />;
      default: return <ClientHomePage setPage={setPage} dishes={dishes} />;
    }
  };

  const renderAdminPage = () => {
     switch (page) {
        case 'admin-dashboard': return <AdminDashboardPage orders={orders} dishes={dishes} setPage={setPage} />;
        case 'admin-plats': return <AdminDishesPage dishes={dishes} onUpdateDishes={handleUpdateDishes} />;
        case 'admin-commandes': return <AdminOrdersPage showNotification={showNotification} orders={orders} onUpdateOrders={handleUpdateOrders}/>;
        case 'admin-traiteur': return <AdminCateringPage />;
        case 'admin-boxs': return <AdminBoxesPage boxes={boxes} onUpdateBoxes={handleUpdateBoxes} showNotification={showNotification}/>;
        case 'admin-compte': return <AdminAccountPage currentUser={currentUser} />;
        case 'admin-contact': return <AdminContactPage />;
        case 'admin-parametres': return <AdminSettingsPage settings={settings} onUpdateSettings={handleUpdateSettings} showNotification={showNotification}/>;
        case 'admin-marketing': return <AdminMarketingPage />;
        case 'admin-ai': return <AdminAiAssistant orders={orders} dishes={dishes} />;
        default: return <AdminDashboardPage orders={orders} dishes={dishes} setPage={setPage} />;
     }
  }

  if (isAdmin) {
    return (
        <AdminLayout currentPage={page} setPage={setPage} onLogout={handleLogout} currentUser={currentUser}>
            {renderAdminPage()}
        </AdminLayout>
    );
  }

  return (
    <div className="bg-orange-50 text-stone-800 antialiased font-sans selection:bg-orange-200 selection:text-orange-900 min-h-screen relative">
      <Notification notifications={notifications} />
      <ClientHeader currentPage={page} setPage={setPage} settings={settings} />
      <ClientAiChat dishes={dishes} settings={settings} />
      <ScrollToTopButton />
      <main className="pb-24 min-h-screen relative z-10">
        {renderClientPage()}
      </main>
      <ClientBottomNav currentPage={page} setPage={setPage} cart={cart} />
    </div>
  );
};

export default App;
