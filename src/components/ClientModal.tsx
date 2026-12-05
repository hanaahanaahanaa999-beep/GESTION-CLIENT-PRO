import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { SECTEURS_ACTIVITE, VILLES_MAROC } from '../data/mockData';
import type { Client, ClientStatut } from '../types';

interface ClientModalProps {
  isOpen: boolean;
  initialClient?: Client | null;
  onClose: () => void;
  onSave: (payload: Omit<Client, 'id' | 'createdAt'>, existingId?: string) => void;
}

interface FormErrors {
  entreprise?: string;
  contact?: string;
  email?: string;
  telephone?: string;
  ice?: string;
}

export function ClientModal({ isOpen, initialClient, onClose, onSave }: ClientModalProps) {
  const [entreprise, setEntreprise] = useState('');
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('+212 ');
  const [ville, setVille] = useState('Casablanca');
  const [secteur, setSecteur] = useState(SECTEURS_ACTIVITE[0]);
  const [ice, setIce] = useState('');
  const [statut, setStatut] = useState<ClientStatut>('Actif');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialClient) {
      setEntreprise(initialClient.entreprise);
      setContact(initialClient.contact);
      setEmail(initialClient.email);
      setTelephone(initialClient.telephone);
      setVille(initialClient.ville);
      setSecteur(initialClient.secteur);
      setIce(initialClient.ice ?? '');
      setStatut(initialClient.statut);
      setNotes(initialClient.notes ?? '');
    } else {
      setEntreprise('');
      setContact('');
      setEmail('');
      setTelephone('+212 ');
      setVille('Casablanca');
      setSecteur(SECTEURS_ACTIVITE[0]);
      setIce('');
      setStatut('Actif');
      setNotes('');
    }
    setErrors({});
  }, [isOpen, initialClient]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (!entreprise.trim()) {
      nextErrors.entreprise = "Le nom de l'entreprise est obligatoire.";
    }
    if (!contact.trim()) {
      nextErrors.contact = 'Le nom du contact principal est obligatoire.';
    }
    if (!email.trim()) {
      nextErrors.email = "L'adresse e-mail est obligatoire.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Format d'e-mail invalide.";
    }
    const phoneDigits = telephone.replace(/\D/g, '');
    if (!telephone.trim() || phoneDigits.length < 9) {
      nextErrors.telephone = 'Veuillez saisir un numéro de téléphone valide (au moins 9 chiffres).';
    }
    if (ice.trim() && !/^\d{15}$/.test(ice.trim())) {
      nextErrors.ice = "L'ICE marocain doit comporter exactement 15 chiffres.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSave(
      {
        entreprise: entreprise.trim(),
        contact: contact.trim(),
        email: email.trim(),
        telephone: telephone.trim(),
        ville,
        secteur,
        ice: ice.trim() || undefined,
        statut,
        notes: notes.trim() || undefined,
      },
      initialClient?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-modal-title"
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="client-modal-title" className="text-base font-semibold text-slate-900">
              {initialClient ? 'Modifier la fiche client' : 'Ajouter un nouveau client'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Renseignez les coordonnées de l’entreprise cliente au Maroc.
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="client-entreprise" className="block text-xs font-medium text-slate-700 mb-1.5">
                Raison sociale / Entreprise <span className="text-red-600">*</span>
              </label>
              <input
                id="client-entreprise"
                type="text"
                required
                aria-invalid={Boolean(errors.entreprise)}
                value={entreprise}
                onChange={(e) => {
                  setEntreprise(e.target.value);
                  if (errors.entreprise) setErrors((prev) => ({ ...prev, entreprise: undefined }));
                }}
                placeholder="Ex. Maroc Distribution & Logistique"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                autoFocus
              />
              {errors.entreprise && <p className="text-xs text-red-600 mt-1">{errors.entreprise}</p>}
            </div>

            <div>
              <label htmlFor="client-contact" className="block text-xs font-medium text-slate-700 mb-1.5">
                Contact principal <span className="text-red-600">*</span>
              </label>
              <input
                id="client-contact"
                type="text"
                required
                aria-invalid={Boolean(errors.contact)}
                value={contact}
                onChange={(e) => {
                  setContact(e.target.value);
                  if (errors.contact) setErrors((prev) => ({ ...prev, contact: undefined }));
                }}
                placeholder="Ex. Samir El Khoury"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.contact && <p className="text-xs text-red-600 mt-1">{errors.contact}</p>}
            </div>

            <div>
              <label htmlFor="client-telephone" className="block text-xs font-medium text-slate-700 mb-1.5">
                Téléphone <span className="text-red-600">*</span>
              </label>
              <input
                id="client-telephone"
                type="tel"
                required
                aria-invalid={Boolean(errors.telephone)}
                value={telephone}
                onChange={(e) => {
                  setTelephone(e.target.value);
                  if (errors.telephone) setErrors((prev) => ({ ...prev, telephone: undefined }));
                }}
                placeholder="+212 6 61 00 00 00"
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.telephone && <p className="text-xs text-red-600 mt-1">{errors.telephone}</p>}
            </div>

            <div>
              <label htmlFor="client-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                E-mail professionnel <span className="text-red-600">*</span>
              </label>
              <input
                id="client-email"
                type="email"
                required
                aria-invalid={Boolean(errors.email)}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="contact@entreprise.ma"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="client-ville" className="block text-xs font-medium text-slate-700 mb-1.5">
                Ville
              </label>
              <select
                id="client-ville"
                value={ville}
                onChange={(e) => setVille(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                {VILLES_MAROC.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="client-secteur" className="block text-xs font-medium text-slate-700 mb-1.5">
                Secteur d’activité
              </label>
              <select
                id="client-secteur"
                value={secteur}
                onChange={(e) => setSecteur(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                {SECTEURS_ACTIVITE.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="client-statut" className="block text-xs font-medium text-slate-700 mb-1.5">
                Statut client
              </label>
              <select
                id="client-statut"
                value={statut}
                onChange={(e) => setStatut(e.target.value as ClientStatut)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                <option value="Actif">Actif</option>
                <option value="Prospect">Prospect</option>
                <option value="Inactif">Inactif</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="client-ice" className="block text-xs font-medium text-slate-700 mb-1.5">
                ICE (Identifiant Commun de l’Entreprise — optionnel)
              </label>
              <input
                id="client-ice"
                type="text"
                maxLength={15}
                value={ice}
                onChange={(e) => setIce(e.target.value.replace(/\s+/g, ''))}
                placeholder="15 chiffres (ex. 001584920000041)"
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.ice && <p className="text-xs text-red-600 mt-1">{errors.ice}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="client-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
                Notes internes
              </label>
              <textarea
                id="client-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Informations de suivi, particularités contractuelles..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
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
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              {initialClient ? 'Enregistrer les modifications' : 'Enregistrer le client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
