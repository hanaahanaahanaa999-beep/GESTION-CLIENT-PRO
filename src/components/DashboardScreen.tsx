import { useEffect, useState } from 'react';
import { ArrowRight, History, Plus } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Client, Demande, DemandePriorite, DemandeStatut, ScreenId } from '../types';
import { formatDateFr, formatDateLimiteFr, isDemandeEnRetard } from '../utils/storage';
import { DemandeDetailPanel } from './DemandeDetailPanel';
import { DemandePrioriteLabel } from './StatusText';

interface DashboardScreenProps {
  clients: Client[];
  demandes: Demande[];
  onNavigate: (screen: ScreenId) => void;
  onOpenNewClient: () => void;
  onOpenNewDemande: (clientId?: string) => void;
  onEditDemande: (demande: Demande) => void;
  onUpdateDemandeStatut: (demandeId: string, statut: DemandeStatut) => void;
}

const STATUTS: DemandeStatut[] = ['Nouvelle', 'En cours', 'En attente', 'Résolue'];

const STATUT_COLORS: Record<DemandeStatut, string> = {
  Nouvelle: '#2563EB',
  'En cours': '#0284C7',
  'En attente': '#D97706',
  Résolue: '#16A34A',
};

const PRIORITE_CONFIG: { priorite: DemandePriorite; color: string; dotClass: string }[] = [
  { priorite: 'Urgente', color: '#DC2626', dotClass: 'bg-red-600' },
  { priorite: 'Haute', color: '#D97706', dotClass: 'bg-amber-600' },
  { priorite: 'Normale', color: '#2563EB', dotClass: 'bg-blue-600' },
  { priorite: 'Basse', color: '#94A3B8', dotClass: 'bg-slate-400' },
];

export function DashboardScreen({
  clients,
  demandes,
  onNavigate,
  onOpenNewClient,
  onOpenNewDemande,
  onEditDemande,
  onUpdateDemandeStatut,
}: DashboardScreenProps) {
  const [selectedDemandeId, setSelectedDemandeId] = useState<string | null>(null);
  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const selectedDemande = demandes.find((d) => d.id === selectedDemandeId) ?? null;

  useEffect(() => {
    if (!selectedDemande) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDemandeId(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedDemande]);

  const totalClients = clients.length;
  const clientsActifs = clients.filter((c) => c.statut === 'Actif').length;
  const nouvellesCount = demandes.filter((d) => d.statut === 'Nouvelle').length;
  const enCoursCount = demandes.filter((d) => d.statut === 'En cours').length;
  const enAttenteCount = demandes.filter((d) => d.statut === 'En attente').length;
  const resoluesCount = demandes.filter((d) => d.statut === 'Résolue').length;
  const ouvertesCount = demandes.length - resoluesCount;
  const enRetardCount = demandes.filter((d) => isDemandeEnRetard(d)).length;
  const urgentesOuvertes = demandes.filter(
    (d) => d.statut !== 'Résolue' && (d.priorite === 'Urgente' || d.priorite === 'Haute')
  ).length;
  const tauxResolution =
    demandes.length > 0 ? Math.round((resoluesCount / demandes.length) * 100) : 0;

  const recentDemandes = [...demandes]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  // Données pour le graphique en barres (demandes par statut)
  const statutChartData = [
    { statut: 'Nouvelle', count: nouvellesCount, color: STATUT_COLORS.Nouvelle },
    { statut: 'En cours', count: enCoursCount, color: STATUT_COLORS['En cours'] },
    { statut: 'En attente', count: enAttenteCount, color: STATUT_COLORS['En attente'] },
    { statut: 'Résolue', count: resoluesCount, color: STATUT_COLORS.Résolue },
  ];

  // Données pour le graphique circulaire (demandes par priorité)
  const prioriteLegendData = PRIORITE_CONFIG.map((item) => {
    const count = demandes.filter((d) => d.priorite === item.priorite).length;
    const pct = demandes.length > 0 ? Math.round((count / demandes.length) * 100) : 0;
    return {
      ...item,
      count,
      pct,
    };
  });

  const prioritePieData = prioriteLegendData.filter((d) => d.count > 0);

  // Répartition par responsable (demandes actives vs total)
  const responsableStats = Array.from(
    demandes.reduce((acc, d) => {
      const current = acc.get(d.responsable) ?? { total: 0, ouvertes: 0 };
      acc.set(d.responsable, {
        total: current.total + 1,
        ouvertes: current.ouvertes + (d.statut !== 'Résolue' ? 1 : 0),
      });
      return acc;
    }, new Map<string, { total: number; ouvertes: number }>())
  ).sort((a, b) => b[1].ouvertes - a[1].ouvertes || b[1].total - a[1].total);

  // Répartition géographique des clients
  const villesStats = Array.from(
    clients.reduce((acc, c) => {
      acc.set(c.ville, (acc.get(c.ville) ?? 0) + 1);
      return acc;
    }, new Map<string, number>())
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Bandeau d'actions rapides de démarrage */}
      <div className="bg-white border border-slate-200 rounded-lg px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Activité commerciale &amp; support client
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Pilotage centralisé du portefeuille clients et des demandes d’intervention.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenNewClient}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Ajouter un client
          </button>
          <button
            type="button"
            onClick={() => onOpenNewDemande()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Nouvelle demande
          </button>
        </div>
      </div>

      {/* Grille KPI 5 colonnes incluant En retard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Portefeuille clients</p>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {totalClients}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {clientsActifs} actifs · {totalClients - clientsActifs} autres
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Demandes ouvertes</p>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {ouvertesCount}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {urgentesOuvertes} haute ou urgente
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Statut « Nouvelle »</p>
          <p className="text-2xl font-bold text-blue-700 font-mono tabular-nums mt-2">
            {nouvellesCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">En attente de prise en charge</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">En retard</p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-2 ${
              enRetardCount > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {enRetardCount}
          </p>
          <p className={`text-xs mt-1 ${enRetardCount > 0 ? 'text-red-700' : 'text-slate-500'}`}>
            {enRetardCount > 0 ? 'Date limite dépassée' : 'Aucune échéance dépassée'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Taux de résolution</p>
          <p className="text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-2">
            {tauxResolution}%
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {resoluesCount} sur {demandes.length} demandes
          </p>
        </div>
      </div>

      {/* Graphiques Recharts : Barres par statut + Circulaire par priorité */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Demandes par statut</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribution en volume sur l’ensemble des demandes ({demandes.length})
              </p>
            </div>
          </div>

          {demandes.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded">
              Aucune demande à représenter pour le moment.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={statutChartData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="statut"
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    formatter={(value) => [`${value} demande(s)`, 'Volume']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={52}>
                    {statutChartData.map((entry) => (
                      <Cell key={entry.statut} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Demandes par priorité</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Répartition proportionnelle des niveaux d’urgence
              </p>
            </div>
          </div>

          {demandes.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded">
              Aucune demande à représenter pour le moment.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={prioritePieData}
                      dataKey="count"
                      nameKey="priorite"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {prioritePieData.map((entry) => (
                        <Cell key={entry.priorite} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [`${value} demande(s)`, String(name)]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="divide-y divide-slate-100">
                {prioriteLegendData.map((item) => (
                  <div
                    key={item.priorite}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-xs shrink-0 ${item.dotClass}`}
                        aria-hidden="true"
                      />
                      <span className="font-medium text-slate-800">{item.priorite}</span>
                    </div>
                    <span className="font-mono tabular-nums text-slate-600">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Corps principal : Tableau des demandes récentes + Synthèse latérale */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Colonne gauche : Demandes récentes */}
        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Dernières demandes enregistrées</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Mettez à jour le statut directement depuis la liste.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('demandes')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              Tout voir
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentDemandes.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-900">Aucune demande enregistrée</p>
              <p className="text-xs text-slate-500 mt-1">
                Créez votre première demande client pour suivre son avancement ici.
              </p>
              <button
                type="button"
                onClick={() => onOpenNewDemande()}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Créer une demande
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pl-6 pr-3 whitespace-nowrap">Réf.</th>
                    <th className="py-2.5 px-3">Objet &amp; Client</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Priorité</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Date limite</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Responsable</th>
                    <th className="py-2.5 pl-3 pr-6 text-right whitespace-nowrap">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {recentDemandes.map((demande) => {
                    const client = clientMap.get(demande.clientId);
                    const enRetard = isDemandeEnRetard(demande);
                    return (
                      <tr
                        key={demande.id}
                        onClick={() => setSelectedDemandeId(demande.id)}
                        className={`cursor-pointer transition-colors ${
                          enRetard ? 'bg-red-50/70 hover:bg-red-50' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td
                          className={`py-3 pl-6 pr-3 font-mono text-xs tabular-nums whitespace-nowrap align-top ${
                            enRetard ? 'text-red-700 font-semibold' : 'text-slate-600'
                          }`}
                        >
                          {demande.id}
                        </td>
                        <td className="py-3 px-3 align-top">
                          <div
                            className={`font-medium leading-snug ${
                              enRetard ? 'text-red-900' : 'text-slate-900'
                            }`}
                          >
                            {demande.objet}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {client ? client.entreprise : 'Client supprimé'}
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono tabular-nums">
                              {formatDateFr(demande.createdAt)}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap align-top">
                          <DemandePrioriteLabel priorite={demande.priorite} />
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap align-top">
                          <div
                            className={`font-mono text-xs tabular-nums ${
                              enRetard ? 'text-red-700 font-semibold' : 'text-slate-700'
                            }`}
                          >
                            {formatDateLimiteFr(demande.dateLimite)}
                          </div>
                          {enRetard && (
                            <div className="text-xs font-semibold text-red-700 mt-0.5">
                              En retard
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap align-top">
                          {demande.responsable}
                        </td>
                        <td
                          className="py-3 pl-3 pr-6 text-right whitespace-nowrap align-top"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <select
                              aria-label={`Statut de la demande ${demande.id}`}
                              value={demande.statut}
                              onChange={(e) =>
                                onUpdateDemandeStatut(demande.id, e.target.value as DemandeStatut)
                              }
                              className="h-8 px-2 text-xs font-medium bg-white border border-slate-200 rounded text-slate-800 focus:outline-none focus:border-blue-600"
                            >
                              {STATUTS.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => setSelectedDemandeId(demande.id)}
                              className="p-1.5 text-slate-500 hover:text-blue-700 rounded hover:bg-blue-50 transition-colors"
                              title="Voir le détail et l'historique"
                              aria-label={`Voir le détail et l'historique de ${demande.id}`}
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Colonne droite : Équipe & Villes */}
        <aside className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="text-sm font-semibold text-slate-900">Charge par responsable</h3>
            {responsableStats.length === 0 ? (
              <p className="text-xs text-slate-500 mt-3">Aucune donnée d’affectation.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {responsableStats.map(([nom, stats]) => (
                  <div key={nom} className="py-2 flex items-center justify-between text-xs">
                    <span className="text-slate-800 font-medium">{nom}</span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {stats.ouvertes} ouvertes / {stats.total} total
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Clients par ville</h3>
              <button
                type="button"
                onClick={() => onNavigate('clients')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                Annuaire
              </button>
            </div>
            {villesStats.length === 0 ? (
              <p className="text-xs text-slate-500 mt-3">Aucun client enregistré.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {villesStats.map(([ville, count]) => (
                  <div key={ville} className="py-2 flex items-center justify-between text-xs">
                    <span className="text-slate-700">{ville}</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Panneau de détail de demande avec historique des statuts */}
      {selectedDemande && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-end bg-slate-900/40"
          onClick={() => setSelectedDemandeId(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Détail de la demande ${selectedDemande.id}`}
        >
          <div
            className="w-full max-w-md h-full bg-white border-l border-slate-200 p-4 overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <DemandeDetailPanel
              demande={selectedDemande}
              client={clientMap.get(selectedDemande.clientId)}
              onClose={() => setSelectedDemandeId(null)}
              onEdit={(d) => {
                setSelectedDemandeId(null);
                onEditDemande(d);
              }}
              onUpdateStatut={onUpdateDemandeStatut}
            />
          </div>
        </div>
      )}
    </div>
  );
}
