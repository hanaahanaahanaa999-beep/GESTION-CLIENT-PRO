import type { ClientStatut, DemandePriorite, DemandeStatut } from '../types';

export function DemandeStatutLabel({ statut }: { statut: DemandeStatut }) {
  const styles: Record<DemandeStatut, string> = {
    Nouvelle: 'text-blue-700 font-semibold',
    'En cours': 'text-sky-700 font-medium',
    'En attente': 'text-amber-700 font-medium',
    Résolue: 'text-emerald-700 font-medium',
  };

  return <span className={`text-xs whitespace-nowrap ${styles[statut]}`}>{statut}</span>;
}

export function DemandePrioriteLabel({ priorite }: { priorite: DemandePriorite }) {
  const styles: Record<DemandePriorite, string> = {
    Basse: 'text-slate-500 font-normal',
    Normale: 'text-slate-700 font-medium',
    Haute: 'text-amber-700 font-semibold',
    Urgente: 'text-red-700 font-semibold',
  };

  return <span className={`text-xs whitespace-nowrap ${styles[priorite]}`}>{priorite}</span>;
}

export function ClientStatutLabel({ statut }: { statut: ClientStatut }) {
  const styles: Record<ClientStatut, string> = {
    Actif: 'text-emerald-700 font-medium',
    Prospect: 'text-blue-700 font-medium',
    Inactif: 'text-slate-500 font-normal',
  };

  return <span className={`text-xs whitespace-nowrap ${styles[statut]}`}>{statut}</span>;
}
