import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Client, ClientStatut, Demande, DemandeStatut } from '../types';
import { formatDateFr, formatDateLimiteFr, isDemandeEnRetard } from '../utils/storage';
import { ClientStatutLabel, DemandePrioriteLabel } from './StatusText';

interface ClientsScreenProps {
  clients: Client[];
  demandes: Demande[];
  onAddClient: () => void;
  onEditClient: (client: Client) => void;
  onDeleteClient: (clientId: string) => void;
  onCreateDemandeForClient: (clientId: string) => void;
  onUpdateDemandeStatut: (demandeId: string, statut: DemandeStatut) => void;
}

const STATUT_FILTERS: Array<'Tous' | ClientStatut> = ['Tous', 'Actif', 'Prospect', 'Inactif'];
const DEMANDE_STATUTS: DemandeStatut[] = ['Nouvelle', 'En cours', 'En attente', 'Résolue'];

export function ClientsScreen({
  clients,
  demandes,
  onAddClient,
  onEditClient,
  onDeleteClient,
  onCreateDemandeForClient,
  onUpdateDemandeStatut,
}: ClientsScreenProps) {
  const [search, setSearch] = useState('');
  const [statutFilter, setStatutFilter] = useState<'Tous' | ClientStatut>('Tous');
  const [villeFilter, setVilleFilter] = useState<string>('Toutes');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [blockedDeleteMessage, setBlockedDeleteMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!deleteTarget) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeleteTarget(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteTarget]);

  const clientStatusCounts = useMemo(() => {
    const counts: Record<ClientStatut, number> = {
      Actif: 0,
      Prospect: 0,
      Inactif: 0,
    };
    for (const c of clients) {
      counts[c.statut] += 1;
    }
    return {
      total: clients.length,
      byStatut: counts,
    };
  }, [clients]);

  const villesDisponibles = useMemo(() => {
    const set = new Set(clients.map((c) => c.ville));
    return ['Toutes', ...Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'))];
  }, [clients]);

  const demandesCountByClient = useMemo(() => {
    const map = new Map<string, { total: number; ouvertes: number }>();
    for (const d of demandes) {
      const current = map.get(d.clientId) ?? { total: 0, ouvertes: 0 };
      map.set(d.clientId, {
        total: current.total + 1,
        ouvertes: current.ouvertes + (d.statut !== 'Résolue' ? 1 : 0),
      });
    }
    return map;
  }, [demandes]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (statutFilter !== 'Tous' && c.statut !== statutFilter) return false;
      if (villeFilter !== 'Toutes' && c.ville !== villeFilter) return false;
      if (!q) return true;
      return (
        c.entreprise.toLowerCase().includes(q) ||
        c.contact.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.ville.toLowerCase().includes(q) ||
        c.secteur.toLowerCase().includes(q) ||
        (c.ice ?? '').includes(q)
      );
    });
  }, [clients, search, statutFilter, villeFilter]);

  const selectedClient = clients.find((c) => c.id === selectedClientId) ?? null;
  const selectedClientDemandes = useMemo(() => {
    if (!selectedClient) return [];
    return demandes
      .filter((d) => d.clientId === selectedClient.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [demandes, selectedClient]);

  return (
    <div className="space-y-4">
      {/* Barre d'outils et filtres */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher entreprise, contact, ville, ICE..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-md border border-slate-200 self-start sm:self-auto"
            role="group"
            aria-label="Filtrer par statut client"
          >
            {STATUT_FILTERS.map((s) => {
              const count =
                s === 'Tous' ? clientStatusCounts.total : clientStatusCounts.byStatut[s];
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatutFilter(s)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    statutFilter === s
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s} <span className="font-mono tabular-nums text-slate-400 ml-1">{count}</span>
                </button>
              );
            })}
          </div>

          <select
            aria-label="Filtrer par ville"
            value={villeFilter}
            onChange={(e) => setVilleFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:border-blue-600"
          >
            {villesDisponibles.map((v) => (
              <option key={v} value={v}>
                {v === 'Toutes' ? 'Toutes les villes' : v}
              </option>
            ))}
          </select>

          <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
            <span className="font-mono font-medium text-slate-800">{filteredClients.length}</span> /{' '}
            <span className="font-mono font-medium text-slate-800">
              {clientStatusCounts.total}
            </span>{' '}
            affiché{filteredClients.length > 1 ? 's' : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={onAddClient}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Ajouter un client
        </button>
      </div>

      {blockedDeleteMessage && (
        <div
          role="alert"
          className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center justify-between gap-4"
        >
          <span>{blockedDeleteMessage}</span>
          <button
            type="button"
            onClick={() => setBlockedDeleteMessage(null)}
            className="text-amber-700 hover:text-amber-950 p-1"
            aria-label="Fermer l'avertissement"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Tableau clients + Fiche détail optionnelle */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div
          className={`${
            selectedClient ? 'xl:col-span-2' : 'xl:col-span-3'
          } bg-white border border-slate-200 rounded-lg overflow-hidden`}
        >
          {clients.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">Aucun client dans votre base</p>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Ajoutez votre premier client marocain pour pouvoir associer des demandes de service et suivre votre portefeuille.
              </p>
              <button
                type="button"
                onClick={onAddClient}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
              >
                <Plus className="w-4 h-4" />
                Ajouter un premier client
              </button>
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900">
                Aucun client ne correspond à ces critères
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatutFilter('Tous');
                  setVilleFilter('Toutes');
                }}
                className="mt-3 text-xs font-medium text-blue-700 hover:underline"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pl-6 pr-3">Entreprise &amp; Secteur</th>
                    <th className="py-2.5 px-3">Contact principal</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Téléphone</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Ville</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Demandes</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Statut</th>
                    <th className="py-2.5 pl-3 pr-6 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredClients.map((client) => {
                    const counts = demandesCountByClient.get(client.id) ?? {
                      total: 0,
                      ouvertes: 0,
                    };
                    const isSelected = selectedClient?.id === client.id;
                    return (
                      <tr
                        key={client.id}
                        onClick={() => setSelectedClientId(client.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-3 pl-6 pr-3 align-top">
                          <div className="font-medium text-slate-900">{client.entreprise}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {client.secteur}
                            {client.ice && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span className="font-mono tabular-nums">ICE {client.ice}</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <div className="text-slate-800">{client.contact}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{client.email}</div>
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap align-top">
                          {client.telephone}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap align-top">
                          {client.ville}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap align-top">
                          <span className="text-slate-900 font-medium">{counts.ouvertes}</span>
                          <span className="text-slate-400"> / {counts.total}</span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap align-top">
                          <ClientStatutLabel statut={client.statut} />
                        </td>
                        <td
                          className="py-3 pl-3 pr-6 text-right whitespace-nowrap align-top"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onCreateDemandeForClient(client.id)}
                              className="px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded transition-colors"
                              title="Nouvelle demande pour ce client"
                            >
                              + Demande
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditClient(client)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 transition-colors"
                              aria-label={`Modifier ${client.entreprise}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-disabled={counts.total > 0}
                              onClick={() => {
                                if (counts.total > 0) {
                                  setBlockedDeleteMessage(
                                    `Suppression impossible : le client « ${client.entreprise} » possède encore ${counts.total} demande${counts.total > 1 ? 's' : ''} associée${counts.total > 1 ? 's' : ''}. Supprimez d’abord ses demandes.`
                                  );
                                  return;
                                }
                                setBlockedDeleteMessage(null);
                                setDeleteTarget(client);
                              }}
                              className={`p-1.5 rounded transition-colors ${
                                counts.total > 0
                                  ? 'text-slate-300 cursor-not-allowed hover:text-slate-400'
                                  : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                              }`}
                              title={
                                counts.total > 0
                                  ? `Suppression bloquée : ${counts.total} demande(s) liée(s)`
                                  : `Supprimer ${client.entreprise}`
                              }
                              aria-label={
                                counts.total > 0
                                  ? `Suppression bloquée pour ${client.entreprise} (${counts.total} demande(s))`
                                  : `Supprimer ${client.entreprise}`
                              }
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

        {/* Panneau latéral Fiche Client */}
        {selectedClient && (
          <aside className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <ClientStatutLabel statut={selectedClient.statut} />
                <h3 className="text-base font-semibold text-slate-900 mt-1">
                  {selectedClient.entreprise}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedClient.ville} · {selectedClient.secteur}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClientId(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                aria-label="Fermer la fiche client"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Contact</dt>
                <dd className="text-slate-900 font-medium text-right">{selectedClient.contact}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">E-mail</dt>
                <dd className="text-slate-900 text-right break-all">{selectedClient.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Téléphone</dt>
                <dd className="text-slate-900 font-mono tabular-nums text-right">
                  {selectedClient.telephone}
                </dd>
              </div>
              {selectedClient.ice && (
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">ICE</dt>
                  <dd className="text-slate-900 font-mono tabular-nums text-right">
                    {selectedClient.ice}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Client depuis</dt>
                <dd className="text-slate-700 font-mono tabular-nums text-right">
                  {formatDateFr(selectedClient.createdAt)}
                </dd>
              </div>
            </dl>

            {selectedClient.notes && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-700 mb-1">Notes</p>
                <p className="text-xs text-slate-600 leading-relaxed">{selectedClient.notes}</p>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-semibold text-slate-900">
                  Demandes associées ({selectedClientDemandes.length})
                </h4>
                <button
                  type="button"
                  onClick={() => onCreateDemandeForClient(selectedClient.id)}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  + Nouvelle demande
                </button>
              </div>

              {selectedClientDemandes.length === 0 ? (
                <p className="text-xs text-slate-500">Aucune demande pour ce client.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {selectedClientDemandes.map((d) => {
                    const enRetard = isDemandeEnRetard(d);
                    return (
                      <li
                        key={d.id}
                        className={`py-2.5 px-2 -mx-2 rounded ${enRetard ? 'bg-red-50/70' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className={`font-mono tabular-nums ${
                              enRetard ? 'text-red-700 font-semibold' : 'text-slate-500'
                            }`}
                          >
                            {d.id}
                          </span>
                          <select
                            aria-label={`Statut de ${d.id}`}
                            value={d.statut}
                            onChange={(e) =>
                              onUpdateDemandeStatut(d.id, e.target.value as DemandeStatut)
                            }
                            className="h-7 px-2 text-xs font-medium bg-white border border-slate-200 rounded text-slate-800 focus:outline-none focus:border-blue-600"
                          >
                            {DEMANDE_STATUTS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                        <p
                          className={`text-xs font-medium mt-1 ${
                            enRetard ? 'text-red-900' : 'text-slate-900'
                          }`}
                        >
                          {d.objet}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                          <DemandePrioriteLabel priorite={d.priorite} />
                          <span aria-hidden="true">·</span>
                          <span>{d.responsable}</span>
                          {d.dateLimite && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`font-mono tabular-nums ${
                                  enRetard ? 'text-red-700 font-semibold' : ''
                                }`}
                              >
                                Échéance {formatDateLimiteFr(d.dateLimite)}
                                {enRetard ? ' (En retard)' : ''}
                              </span>
                            </>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="pt-3 border-t border-slate-200">
              {selectedClientDemandes.length > 0 ? (
                <p className="text-xs text-slate-500">
                  Suppression impossible tant que des demandes sont associées à ce client.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(selectedClient)}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  Supprimer ce client
                </button>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Modale de confirmation de suppression de client (uniquement sans demandes) */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-client-title"
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 id="delete-client-title" className="text-base font-semibold text-slate-900">
                Confirmer la suppression du client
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
                Voulez-vous supprimer le client{' '}
                <span className="font-semibold text-slate-900">{deleteTarget.entreprise}</span> ?
              </p>
              <p className="text-xs text-slate-500">
                Ce client n’a aucune demande associée. Cette action est définitive.
              </p>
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
                  onDeleteClient(deleteTarget.id);
                  if (selectedClientId === deleteTarget.id) setSelectedClientId(null);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 whitespace-nowrap"
              >
                Supprimer le client
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
