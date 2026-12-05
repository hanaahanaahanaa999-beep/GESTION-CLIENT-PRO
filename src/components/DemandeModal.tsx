import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { RESPONSABLES_EQUIPE } from '../data/mockData';
import type { Client, Demande, DemandePriorite, DemandeStatut } from '../types';

interface DemandeModalProps {
  isOpen: boolean;
  clients: Client[];
  preselectedClientId?: string;
  initialDemande?: Demande | null;
  onClose: () => void;
  onSave: (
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
  ) => void;
  onRequestNewClient: () => void;
}

interface FormErrors {
  clientId?: string;
  objet?: string;
  responsable?: string;
}

const PRIORITES: DemandePriorite[] = ['Basse', 'Normale', 'Haute', 'Urgente'];
const STATUTS: DemandeStatut[] = ['Nouvelle', 'En cours', 'En attente', 'Résolue'];

export function DemandeModal({
  isOpen,
  clients,
  preselectedClientId,
  initialDemande,
  onClose,
  onSave,
  onRequestNewClient,
}: DemandeModalProps) {
  const [clientId, setClientId] = useState('');
  const [objet, setObjet] = useState('');
  const [description, setDescription] = useState('');
  const [priorite, setPriorite] = useState<DemandePriorite>('Normale');
  const [responsable, setResponsable] = useState(RESPONSABLES_EQUIPE[0]);
  const [statut, setStatut] = useState<DemandeStatut>('Nouvelle');
  const [dateLimite, setDateLimite] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialDemande) {
      setClientId(initialDemande.clientId);
      setObjet(initialDemande.objet);
      setDescription(initialDemande.description ?? '');
      setPriorite(initialDemande.priorite);
      setResponsable(initialDemande.responsable);
      setStatut(initialDemande.statut);
      setDateLimite(initialDemande.dateLimite ?? '');
    } else {
      setClientId(preselectedClientId ?? '');
      setObjet('');
      setDescription('');
      setPriorite('Normale');
      setResponsable(RESPONSABLES_EQUIPE[0]);
      setStatut('Nouvelle');
      setDateLimite('');
    }
    setErrors({});
  }, [isOpen, initialDemande, preselectedClientId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialDemande);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (!clientId || !clients.some((c) => c.id === clientId)) {
      nextErrors.clientId = 'Veuillez sélectionner un client (champ obligatoire).';
    }
    if (!objet.trim()) {
      nextErrors.objet = "L'objet de la demande est obligatoire.";
    }
    if (!responsable.trim()) {
      nextErrors.responsable = 'Veuillez assigner un responsable (champ obligatoire).';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSave(
      {
        clientId,
        objet: objet.trim(),
        description: description.trim() || undefined,
        priorite,
        responsable,
        statut: isEditing ? statut : 'Nouvelle',
        dateLimite: dateLimite || undefined,
      },
      initialDemande?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="demande-modal-title"
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="demande-modal-title" className="text-base font-semibold text-slate-900">
              {isEditing ? `Modifier la demande ${initialDemande?.id}` : 'Créer une nouvelle demande'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEditing
                ? 'Mettez à jour l’affectation, la priorité ou le statut de la demande.'
                : 'Toute nouvelle demande est enregistrée avec le statut initial « Nouvelle ».'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
            aria-label="Fermer la fenêtre"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="demande-client" className="block text-xs font-medium text-slate-700">
                Client concerné <span className="text-red-600">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestNewClient();
                }}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap"
              >
                + Nouveau client
              </button>
            </div>
            {clients.length === 0 ? (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600 flex items-center justify-between gap-3">
                <span>Aucun client enregistré. Créez un client avant d’ouvrir une demande.</span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestNewClient();
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  Ajouter un client
                </button>
              </div>
            ) : (
              <select
                id="demande-client"
                required
                aria-invalid={Boolean(errors.clientId)}
                value={clientId}
                onChange={(e) => {
                  setClientId(e.target.value);
                  if (errors.clientId) setErrors((prev) => ({ ...prev, clientId: undefined }));
                }}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                <option value="">— Sélectionner un client obligatoire —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.entreprise} · {c.ville}
                  </option>
                ))}
              </select>
            )}
            {errors.clientId && <p className="text-xs text-red-600 mt-1">{errors.clientId}</p>}
          </div>

          <div>
            <label htmlFor="demande-objet" className="block text-xs font-medium text-slate-700 mb-1.5">
              Objet de la demande <span className="text-red-600">*</span>
            </label>
            <input
              id="demande-objet"
              type="text"
              required
              aria-invalid={Boolean(errors.objet)}
              value={objet}
              onChange={(e) => {
                setObjet(e.target.value);
                if (errors.objet) setErrors((prev) => ({ ...prev, objet: undefined }));
              }}
              placeholder="Ex. Paramétrage accès facturation multi-sites"
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
            {errors.objet && <p className="text-xs text-red-600 mt-1">{errors.objet}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Priorité <span className="text-red-600">*</span>
              </span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-md border border-slate-200">
                {PRIORITES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriorite(p)}
                    className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      priorite === p
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="demande-responsable" className="block text-xs font-medium text-slate-700 mb-1.5">
                Responsable assigné <span className="text-red-600">*</span>
              </label>
              <select
                id="demande-responsable"
                required
                aria-invalid={Boolean(errors.responsable)}
                value={responsable}
                onChange={(e) => {
                  setResponsable(e.target.value);
                  if (errors.responsable) setErrors((prev) => ({ ...prev, responsable: undefined }));
                }}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                {RESPONSABLES_EQUIPE.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {errors.responsable && <p className="text-xs text-red-600 mt-1">{errors.responsable}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="demande-statut" className="block text-xs font-medium text-slate-700 mb-1.5">
                Statut
              </label>
              {isEditing ? (
                <select
                  id="demande-statut"
                  value={statut}
                  onChange={(e) => setStatut(e.target.value as DemandeStatut)}
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                >
                  {STATUTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : (
                <div
                  id="demande-statut"
                  className="h-10 px-3 flex items-center justify-between bg-slate-50 border border-slate-200 rounded-md text-sm"
                >
                  <span className="font-semibold text-blue-700">Nouvelle</span>
                  <span className="text-xs text-slate-500">Initial</span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="demande-date-limite" className="block text-xs font-medium text-slate-700 mb-1.5">
                Date limite
              </label>
              <input
                id="demande-date-limite"
                type="date"
                value={dateLimite}
                onChange={(e) => setDateLimite(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="demande-description" className="block text-xs font-medium text-slate-700 mb-1.5">
              Détails complémentaires (optionnel)
            </label>
            <textarea
              id="demande-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contexte technique, échéance souhaitée ou contact sur site..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={clients.length === 0}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              {isEditing ? 'Mettre à jour la demande' : 'Créer la demande'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
