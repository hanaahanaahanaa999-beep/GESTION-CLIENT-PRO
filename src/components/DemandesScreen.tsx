import { useEffect, useMemo, useState } from 'react';
import { History, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Client, Demande, DemandePriorite, DemandeStatut } from '../types';
import { formatDateLimiteFr, formatDateTimeFr, isDemandeEnRetard } from '../utils/storage';
import { DemandeDetailPanel } from './DemandeDetailPanel';
import { DemandePrioriteLabel } from './StatusText';

interface DemandesScreenProps {
  clients: Client[];
  demandes: Demande[];
  onAddDemande: () => void;
  onEditDemande: (demande: Demande) => void;
  onDeleteDemande: (demandeId: string) => void;
  onUpdateDemandeStatut: (demandeId: string, statut: DemandeStatut) => void;
}

const STATUT_FILTERS: Array<'Toutes' | DemandeStatut> = [
  'Toutes',
  'Nouvelle',
  'En cours',
  'En attente',
  'Résolue',
];
const PRIORITE_FILTERS: Array<'Toutes' | DemandePriorite> = [
  'Toutes',
  'Urgente',
  'Haute',
  'Normale',
  'Basse',
];
const ALL_STATUTS: DemandeStatut[] = ['Nouvelle', 'En cours', 'En attente', 'Résolue'];

const STATUT_SELECT_STYLES: Record<DemandeStatut, string> = {
  Nouvelle: 'text-blue-700 border-blue-200 bg-blue-50/40',
  'En cours': 'text-sky-700 border-sky-200 bg-sky-50/40',
  'En attente': 'text-amber-700 border-amber-200 bg-amber-50/40',
  Résolue: 'text-emerald-700 border-emerald-200 bg-emerald-50/40',
};

export function DemandesScreen({
  clients,
  demandes,
  onAddDemande,
  onEditDemande,
  onDeleteDemande,
  onUpdateDemandeStatut,
}: DemandesScreenProps) {
  const [search, setSearch] = useState('');
  const [statutFilter, setStatutFilter] = useState<'Toutes' | DemandeStatut>('Toutes');
  const [prioriteFilter, setPrioriteFilter] = useState<'Toutes' | DemandePriorite>('Toutes');
  const [clientFilter, setClientFilter] = useState<string>('Tous');
  const [selectedDemandeId, setSelectedDemandeId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Demande | null>(null);

  useEffect(() => {
    if (!deleteTarget && !selectedDemandeId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deleteTarget) setDeleteTarget(null);
        else if (selectedDemandeId) setSelectedDemandeId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteTarget, selectedDemandeId]);

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const selectedDemande = demandes.find((d) => d.id === selectedDemandeId) ?? null;

  // Compteurs calculés strictement depuis la liste complète des demandes
  const fullCounts = useMemo(() => {
    const byStatut: Record<DemandeStatut, number> = {
      Nouvelle: 0,
      'En cours': 0,
      'En attente': 0,
      Résolue: 0,
    };
    const byPriorite: Record<DemandePriorite, number> = {
      Urgente: 0,
      Haute: 0,
      Normale: 0,
      Basse: 0,
    };
    let enRetard = 0;
    for (const d of demandes) {
      byStatut[d.statut] += 1;
      byPriorite[d.priorite] += 1;
      if (isDemandeEnRetard(d)) {
        enRetard += 1;
      }
    }
    return {
      total: demandes.length,
      ouvertes: demandes.length - byStatut.Résolue,
      enRetard,
      byStatut,
      byPriorite,
    };
  }, [demandes]);

  const filteredDemandes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...demandes]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((d) => {
        if (statutFilter !== 'Toutes' && d.statut !== statutFilter) return false;
        if (prioriteFilter !== 'Toutes' && d.priorite !== prioriteFilter) return false;
        if (clientFilter !== 'Tous' && d.clientId !== clientFilter) return false;
        if (!q) return true;
        const client = clientMap.get(d.clientId);
        return (
          d.id.toLowerCase().includes(q) ||
          d.objet.toLowerCase().includes(q) ||
          (d.description ?? '').toLowerCase().includes(q) ||
          d.responsable.toLowerCase().includes(q) ||
          (client?.entreprise.toLowerCase().includes(q) ?? false)
        );
      });
  }, [demandes, search, statutFilter, prioriteFilter, clientFilter, clientMap]);

  const hasActiveFilters =
    search.trim() !== '' ||
    statutFilter !== 'Toutes' ||
    prioriteFilter !== 'Toutes' ||
    clientFilter !== 'Tous';

  const resetFilters = () => {
    setSearch('');
    setStatutFilter('Toutes');
    setPrioriteFilter('Toutes');
    setClientFilter('Tous');
  };

  return (
    <div className="space-y-4">
      {/* Compteurs globaux calculés depuis la liste complète */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-xs text-slate-500">Total demandes</p>
          <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {fullCounts.total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-xs text-slate-500">Nouvelles</p>
          <p className="text-xl font-bold font-mono tabular-nums text-blue-700 mt-1">
            {fullCounts.byStatut.Nouvelle}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-xs text-slate-500">En cours</p>
          <p className="text-xl font-bold font-mono tabular-nums text-sky-700 mt-1">
            {fullCounts.byStatut['En cours']}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-xs text-slate-500">En attente</p>
          <p className="text-xl font-bold font-mono tabular-nums text-amber-700 mt-1">
            {fullCounts.byStatut['En attente']}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-xs text-slate-500">Résolues</p>
          <p className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {fullCounts.byStatut.Résolue}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-xs text-slate-500">En retard</p>
          <p
            className={`text-xl font-bold font-mono tabular-nums mt-1 ${
              fullCounts.enRetard > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {fullCounts.enRetard}
          </p>
        </div>
      </div>

      {/* Barre de recherche et filtres par statut et priorité */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher réf., objet, client, responsable..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <select
              aria-label="Filtrer par client"
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="h-9 px-3 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:border-blue-600 max-w-xs"
            >
              <option value="Tous">Tous les clients ({clients.length})</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.entreprise}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onAddDemande}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Nouvelle demande
          </button>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            {/* Filtre par statut avec compteurs de la liste complète */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Statut :</span>
              <div
                className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200"
                role="group"
                aria-label="Filtrer par statut de demande"
              >
                {STATUT_FILTERS.map((s) => {
                  const count = s === 'Toutes' ? fullCounts.total : fullCounts.byStatut[s];
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatutFilter(s)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        statutFilter === s
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {s}{' '}
                      <span className="font-mono tabular-nums text-slate-400 ml-1">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filtre par priorité avec compteurs de la liste complète */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                Priorité :
              </span>
              <div
                className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200"
                role="group"
                aria-label="Filtrer par priorité de demande"
              >
                {PRIORITE_FILTERS.map((p) => {
                  const count = p === 'Toutes' ? fullCounts.total : fullCounts.byPriorite[p];
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPrioriteFilter(p)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        prioriteFilter === p
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {p}{' '}
                      <span className="font-mono tabular-nums text-slate-400 ml-1">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
            <span className="tabular-nums">
              <span className="font-mono font-medium text-slate-800">
                {filteredDemandes.length}
              </span>{' '}
              affichée{filteredDemandes.length > 1 ? 's' : ''} sur{' '}
              <span className="font-mono font-medium text-slate-800">{fullCounts.total}</span>
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-blue-700 font-medium hover:underline whitespace-nowrap"
              >
                Réinitialiser
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tableau des demandes */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {demandes.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-900">Aucune demande enregistrée</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Créez une demande en sélectionnant un client obligatoire, un objet, une priorité et un
              responsable.
            </p>
            <button
              type="button"
              onClick={onAddDemande}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
            >
              <Plus className="w-4 h-4" />
              Créer la première demande
            </button>
          </div>
        ) : filteredDemandes.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">
              Aucune demande ne correspond aux filtres actifs
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 text-xs font-medium text-blue-700 hover:underline"
            >
              Réinitialiser tous les filtres
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-6 pr-3 whitespace-nowrap">Référence</th>
                  <th className="py-2.5 px-3">Objet</th>
                  <th className="py-2.5 px-3">Client</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Priorité</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Responsable</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Date limite</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Créée le</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Statut</th>
                  <th className="py-2.5 pl-3 pr-6 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredDemandes.map((demande) => {
                  const client = clientMap.get(demande.clientId);
                  const enRetard = isDemandeEnRetard(demande);
                  const isSelected = selectedDemande?.id === demande.id;
                  return (
                    <tr
                      key={demande.id}
                      onClick={() => setSelectedDemandeId(demande.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/60'
                          : enRetard
                            ? 'bg-red-50/70 hover:bg-red-50'
                            : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td
                        className={`py-3 pl-6 pr-3 font-mono text-xs font-medium tabular-nums whitespace-nowrap align-top ${
                          enRetard ? 'text-red-700' : 'text-slate-600'
                        }`}
                      >
                        {demande.id}
                      </td>
                      <td className="py-3 px-3 align-top max-w-md">
                        <div
                          className={`font-medium leading-snug ${
                            enRetard ? 'text-red-900' : 'text-slate-900'
                          }`}
                        >
                          {demande.objet}
                        </div>
                        {demande.description && (
                          <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                            {demande.description}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div className="text-sm text-slate-900 font-medium">
                          {client ? client.entreprise : 'Client introuvable'}
                        </div>
                        {client && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            {client.ville} · {client.contact}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap align-top">
                        <DemandePrioriteLabel priorite={demande.priorite} />
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap align-top">
                        {demande.responsable}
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
                      <td className="py-3 px-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap align-top">
                        {formatDateTimeFr(demande.createdAt)}
                      </td>
                      <td
                        className="py-3 px-3 whitespace-nowrap align-top"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label={`Modifier le statut de ${demande.id}`}
                          value={demande.statut}
                          onChange={(e) =>
                            onUpdateDemandeStatut(demande.id, e.target.value as DemandeStatut)
                          }
                          className={`h-8 px-2.5 text-xs font-semibold border rounded focus:outline-none focus:border-blue-600 ${
                            STATUT_SELECT_STYLES[demande.statut]
                          }`}
                        >
                          {ALL_STATUTS.map((s) => (
                            <option key={s} value={s} className="bg-white text-slate-900">
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td
                        className="py-3 pl-3 pr-6 text-right whitespace-nowrap align-top"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedDemandeId(demande.id)}
                            className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors ${
                              isSelected
                                ? 'text-blue-700 bg-blue-100/70'
                                : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50'
                            }`}
                            title="Voir le détail et l'historique des statuts"
                            aria-label={`Détail et historique de ${demande.id}`}
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>Historique</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditDemande(demande)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 transition-colors"
                            aria-label={`Modifier ${demande.id}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(demande)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                            aria-label={`Supprimer ${demande.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
      </div>

      {/* Panneau latéral de détail et d'historique des statuts */}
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

      {/* Modale de confirmation de suppression de demande */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-demande-title"
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 id="delete-demande-title" className="text-base font-semibold text-slate-900">
                Confirmer la suppression
              </h2>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-2 text-sm text-slate-600">
              <p>
                Voulez-vous vraiment supprimer la demande{' '}
                <span className="font-mono font-semibold text-slate-900">{deleteTarget.id}</span> ?
              </p>
              <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded p-3">
                <span className="font-medium block text-slate-900">{deleteTarget.objet}</span>
                <span className="text-slate-500 mt-1 block">
                  Client : {clientMap.get(deleteTarget.clientId)?.entreprise ?? 'Inconnu'}
                </span>
              </p>
              <p className="text-xs text-slate-500">Cette action est définitive.</p>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteDemande(deleteTarget.id);
                  if (selectedDemandeId === deleteTarget.id) setSelectedDemandeId(null);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 whitespace-nowrap"
              >
                Supprimer la demande
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
