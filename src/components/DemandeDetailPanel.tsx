import { ArrowRight, Pencil, X } from 'lucide-react';
import type { Client, Demande, DemandeStatut } from '../types';
import {
  formatDateLimiteFr,
  formatDateTimeFullFr,
  isDemandeEnRetard,
} from '../utils/storage';
import { DemandePrioriteLabel, DemandeStatutLabel } from './StatusText';

interface DemandeDetailPanelProps {
  demande: Demande;
  client?: Client;
  onClose: () => void;
  onEdit: (demande: Demande) => void;
  onUpdateStatut: (demandeId: string, statut: DemandeStatut) => void;
}

const ALL_STATUTS: DemandeStatut[] = ['Nouvelle', 'En cours', 'En attente', 'Résolue'];

export function DemandeDetailPanel({
  demande,
  client,
  onClose,
  onEdit,
  onUpdateStatut,
}: DemandeDetailPanelProps) {
  const enRetard = isDemandeEnRetard(demande);
  const historyNewestFirst = [...(demande.historiqueStatuts ?? [])].reverse();

  return (
    <aside
      className="bg-white border border-slate-200 rounded-lg p-5 space-y-5"
      aria-label={`Détail de la demande ${demande.id}`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`font-mono font-semibold tabular-nums ${
                enRetard ? 'text-red-700' : 'text-slate-500'
              }`}
            >
              {demande.id}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <DemandePrioriteLabel priorite={demande.priorite} />
            {enRetard && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="font-semibold text-red-700">En retard</span>
              </>
            )}
          </div>
          <h3
            className={`text-base font-semibold mt-1 leading-snug ${
              enRetard ? 'text-red-900' : 'text-slate-900'
            }`}
          >
            {demande.objet}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-slate-700 rounded shrink-0"
          aria-label="Fermer le panneau de détail"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <dl className="space-y-2.5 text-xs">
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Client</dt>
          <dd className="text-slate-900 font-medium text-right">
            {client ? `${client.entreprise} · ${client.ville}` : 'Client introuvable'}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Responsable</dt>
          <dd className="text-slate-900 font-medium text-right">{demande.responsable}</dd>
        </div>
        <div className="flex justify-between gap-4 items-center">
          <dt className="text-slate-500">Statut actuel</dt>
          <dd>
            <select
              aria-label={`Changer le statut de ${demande.id} depuis le détail`}
              value={demande.statut}
              onChange={(e) => onUpdateStatut(demande.id, e.target.value as DemandeStatut)}
              className="h-8 px-2.5 text-xs font-semibold bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-blue-600"
            >
              {ALL_STATUTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Date limite</dt>
          <dd
            className={`font-mono tabular-nums text-right ${
              enRetard ? 'text-red-700 font-semibold' : 'text-slate-900'
            }`}
          >
            {formatDateLimiteFr(demande.dateLimite)}
            {enRetard ? ' (En retard)' : ''}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Créée le</dt>
          <dd className="text-slate-700 font-mono tabular-nums text-right">
            {formatDateTimeFullFr(demande.createdAt)}
          </dd>
        </div>
      </dl>

      {demande.description && (
        <div className="pt-3 border-t border-slate-100">
          <p className="text-xs font-medium text-slate-700 mb-1">Description</p>
          <p className="text-xs text-slate-600 leading-relaxed">{demande.description}</p>
        </div>
      )}

      {/* Historique des changements de statut */}
      <div className="pt-3 border-t border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-slate-900">
            Historique des statuts ({historyNewestFirst.length})
          </h4>
          <button
            type="button"
            onClick={() => onEdit(demande)}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
          >
            <Pencil className="w-3 h-3" />
            Modifier
          </button>
        </div>

        {historyNewestFirst.length === 0 ? (
          <p className="text-xs text-slate-500">
            Aucun changement de statut enregistré depuis la création.
          </p>
        ) : (
          <ol className="divide-y divide-slate-100">
            {historyNewestFirst.map((entry) => (
              <li key={entry.id} className="py-2.5 space-y-1">
                <div className="flex items-center gap-2 text-xs flex-wrap">
                  <DemandeStatutLabel statut={entry.ancienStatut} />
                  <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                  <DemandeStatutLabel statut={entry.nouveauStatut} />
                </div>
                <div className="font-mono text-xs text-slate-500 tabular-nums">
                  {formatDateTimeFullFr(entry.changedAt)}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  );
}
