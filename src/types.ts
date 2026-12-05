export type ScreenId = 'dashboard' | 'clients' | 'demandes';

export type ClientStatut = 'Actif' | 'Prospect' | 'Inactif';

export interface Client {
  id: string;
  entreprise: string;
  contact: string;
  email: string;
  telephone: string;
  ville: string;
  secteur: string;
  ice?: string;
  statut: ClientStatut;
  notes?: string;
  createdAt: string;
}

export type DemandePriorite = 'Basse' | 'Normale' | 'Haute' | 'Urgente';

export type DemandeStatut = 'Nouvelle' | 'En cours' | 'En attente' | 'Résolue';

export interface DemandeStatutHistorique {
  id: string;
  ancienStatut: DemandeStatut;
  nouveauStatut: DemandeStatut;
  changedAt: string;
}

export interface Demande {
  id: string;
  clientId: string;
  objet: string;
  description?: string;
  priorite: DemandePriorite;
  responsable: string;
  statut: DemandeStatut;
  dateLimite?: string;
  historiqueStatuts: DemandeStatutHistorique[];
  createdAt: string;
  updatedAt: string;
}

export interface AppData {
  clients: Client[];
  demandes: Demande[];
}
