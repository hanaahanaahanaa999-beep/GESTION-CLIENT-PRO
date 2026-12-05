import { useEffect, useState } from 'react';
import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  Menu,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { ClientModal } from './components/ClientModal';
import { ClientsScreen } from './components/ClientsScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { DemandeModal } from './components/DemandeModal';
import { DemandesScreen } from './components/DemandesScreen';
import { PME_INFO } from './data/mockData';
import type {
  AppData,
  Client,
  Demande,
  DemandePriorite,
  DemandeStatut,
  ScreenId,
} from './types';
import {
  generateClientId,
  generateDemandeId,
  loadAppData,
  resetAppData,
  saveAppData,
} from './utils/storage';

const SCREEN_TITLES: Record<ScreenId, string> = {
  dashboard: 'Tableau de bord',
  clients: 'Clients',
  demandes: 'Demandes',
};

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeScreen, setActiveScreen] = useState<ScreenId>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Modales Clients & Demandes
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const [demandeModalOpen, setDemandeModalOpen] = useState(false);
  const [editingDemande, setEditingDemande] = useState<Demande | null>(null);
  const [preselectedClientId, setPreselectedClientId] = useState<string | undefined>(undefined);

  // Confirmation réinitialisation données fictives
  const [confirmReset, setConfirmReset] = useState(false);

  // Message de confirmation discret
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const handleSaveClient = (payload: Omit<Client, 'id' | 'createdAt'>, existingId?: string) => {
    if (existingId) {
      setData((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === existingId ? { ...c, ...payload } : c)),
      }));
      setFeedback(`Client « ${payload.entreprise} » mis à jour.`);
    } else {
      const newId = generateClientId(data.clients.map((c) => c.id));
      const newClient: Client = {
        ...payload,
        id: newId,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        clients: [newClient, ...prev.clients],
      }));
      setFeedback(`Client « ${payload.entreprise} » ajouté.`);
    }
  };

  const handleDeleteClient = (clientId: string) => {
    const target = data.clients.find((c) => c.id === clientId);
    const linkedDemandesCount = data.demandes.filter((d) => d.clientId === clientId).length;
    if (linkedDemandesCount > 0) {
      setFeedback(
        `Suppression impossible : « ${target?.entreprise ?? 'Ce client'} » possède encore ${linkedDemandesCount} demande${linkedDemandesCount > 1 ? 's' : ''}.`
      );
      return;
    }

    setData((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== clientId),
    }));
    if (target) {
      setFeedback(`Client « ${target.entreprise} » supprimé.`);
    }
  };

  const handleSaveDemande = (
    payload: {
      clientId: string;
      objet: string;
      description?: string;
      priorite: DemandePriorite;
      responsable: string;
      statut: DemandeStatut;
      dateLimite?: string;
    },
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    if (existingId) {
      setData((prev) => ({
        ...prev,
        demandes: prev.demandes.map((d) => {
          if (d.id !== existingId) return d;
          const nextHistory =
            d.statut !== payload.statut
              ? [
                  ...d.historiqueStatuts,
                  {
                    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    ancienStatut: d.statut,
                    nouveauStatut: payload.statut,
                    changedAt: now,
                  },
                ]
              : d.historiqueStatuts;
          return {
            ...d,
            ...payload,
            historiqueStatuts: nextHistory,
            updatedAt: now,
          };
        }),
      }));
      setFeedback(`Demande ${existingId} mise à jour.`);
    } else {
      const newId = generateDemandeId(data.demandes.map((d) => d.id));
      const newDemande: Demande = {
        id: newId,
        clientId: payload.clientId,
        objet: payload.objet,
        description: payload.description,
        priorite: payload.priorite,
        responsable: payload.responsable,
        statut: 'Nouvelle',
        dateLimite: payload.dateLimite,
        historiqueStatuts: [],
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        demandes: [newDemande, ...prev.demandes],
      }));
      setFeedback(`Demande ${newId} créée avec le statut Nouvelle.`);
    }
  };

  const handleUpdateDemandeStatut = (demandeId: string, statut: DemandeStatut) => {
    const target = data.demandes.find((d) => d.id === demandeId);
    if (!target || target.statut === statut) return;
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      demandes: prev.demandes.map((d) => {
        if (d.id !== demandeId || d.statut === statut) return d;
        return {
          ...d,
          statut,
          updatedAt: now,
          historiqueStatuts: [
            ...d.historiqueStatuts,
            {
              id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              ancienStatut: d.statut,
              nouveauStatut: statut,
              changedAt: now,
            },
          ],
        };
      }),
    }));
    setFeedback(`Statut de ${demandeId} passé à « ${statut} ».`);
  };

  const handleDeleteDemande = (demandeId: string) => {
    setData((prev) => ({
      ...prev,
      demandes: prev.demandes.filter((d) => d.id !== demandeId),
    }));
    setFeedback(`Demande ${demandeId} supprimée.`);
  };

  const handleOpenNewClient = () => {
    setEditingClient(null);
    setClientModalOpen(true);
  };

  const handleOpenEditClient = (client: Client) => {
    setEditingClient(client);
    setClientModalOpen(true);
  };

  const handleOpenNewDemande = (clientId?: string) => {
    setEditingDemande(null);
    setPreselectedClientId(clientId);
    setDemandeModalOpen(true);
  };

  const handleOpenEditDemande = (demande: Demande) => {
    setEditingDemande(demande);
    setPreselectedClientId(undefined);
    setDemandeModalOpen(true);
  };

  const handleResetDemoData = () => {
    const fresh = resetAppData();
    setData(fresh);
    setConfirmReset(false);
    setFeedback('Données fictives réinitialisées.');
  };

  const openDemandesCount = data.demandes.filter((d) => d.statut !== 'Résolue').length;

  const navItems: {
    id: ScreenId;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'clients', label: 'Clients', icon: Building2, count: data.clients.length },
    { id: 'demandes', label: 'Demandes', icon: ClipboardList, count: openDemandesCount },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-slate-200">
        <div className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
          Gestion Client Pro
        </div>
        <div className="text-xs text-slate-500 mt-0.5 truncate">
          {PME_INFO.nom} · {PME_INFO.ville}
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navigation principale">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveScreen(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive ? 'text-blue-700 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-3">
        <div className="text-xs text-slate-500 leading-relaxed">
          <p className="font-medium text-slate-700">{PME_INFO.raisonSociale}</p>
          <p>Sauvegarde locale navigateur</p>
        </div>
        {confirmReset ? (
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-2">
            <p className="text-xs text-slate-700">Restaurer les données initiales ?</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDemoData}
                className="px-2.5 py-1 text-xs font-medium text-white bg-slate-900 rounded hover:bg-slate-800"
              >
                Confirmer
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900"
              >
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser données fictives
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Drawer Mobile */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white border-r border-slate-200 h-full">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-4 right-3 p-1.5 text-slate-400 hover:text-slate-700"
              aria-label="Fermer le menu"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Espace de travail principal */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 whitespace-nowrap">
                Gestion Client Pro
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="text-base font-semibold text-slate-900 truncate">
                {SCREEN_TITLES[activeScreen]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleOpenNewClient}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Nouveau client</span>
              <span className="sm:hidden">Client</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenNewDemande()}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Nouvelle demande</span>
              <span className="sm:hidden">Demande</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {feedback && (
            <div
              role="status"
              className="mb-4 px-4 py-2.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-800 flex items-center justify-between gap-4"
            >
              <span>{feedback}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Fermer la notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeScreen === 'dashboard' && (
            <DashboardScreen
              clients={data.clients}
              demandes={data.demandes}
              onNavigate={setActiveScreen}
              onOpenNewClient={handleOpenNewClient}
              onOpenNewDemande={handleOpenNewDemande}
              onEditDemande={handleOpenEditDemande}
              onUpdateDemandeStatut={handleUpdateDemandeStatut}
            />
          )}

          {activeScreen === 'clients' && (
            <ClientsScreen
              clients={data.clients}
              demandes={data.demandes}
              onAddClient={handleOpenNewClient}
              onEditClient={handleOpenEditClient}
              onDeleteClient={handleDeleteClient}
              onCreateDemandeForClient={(clientId) => handleOpenNewDemande(clientId)}
              onUpdateDemandeStatut={handleUpdateDemandeStatut}
            />
          )}

          {activeScreen === 'demandes' && (
            <DemandesScreen
              clients={data.clients}
              demandes={data.demandes}
              onAddDemande={() => handleOpenNewDemande()}
              onEditDemande={handleOpenEditDemande}
              onDeleteDemande={handleDeleteDemande}
              onUpdateDemandeStatut={handleUpdateDemandeStatut}
            />
          )}
        </main>
      </div>

      {/* Modales */}
      <ClientModal
        isOpen={clientModalOpen}
        initialClient={editingClient}
        onClose={() => {
          setClientModalOpen(false);
          setEditingClient(null);
        }}
        onSave={handleSaveClient}
      />

      <DemandeModal
        isOpen={demandeModalOpen}
        clients={data.clients}
        preselectedClientId={preselectedClientId}
        initialDemande={editingDemande}
        onClose={() => {
          setDemandeModalOpen(false);
          setEditingDemande(null);
          setPreselectedClientId(undefined);
        }}
        onSave={handleSaveDemande}
        onRequestNewClient={handleOpenNewClient}
      />
    </div>
  );
}
