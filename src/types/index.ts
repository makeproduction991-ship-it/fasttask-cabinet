// Types for the Legal Practice Management Dashboard

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  avatar?: string;
  initials: string;
}

export interface Client {
  id: string;
  nom: string;
  prenom: string;
  telephone: string;
  email: string;
  adresse: string;
  type: 'particulier' | 'entreprise' | 'association' | 'administration';
  nombreDossiers: number;
  dernierContact: string;
  statut: 'actif' | 'inactif' | 'prospect';
  dateInscription: string;
  notes: string;
}

export interface Dossier {
  id: string;
  reference: string;
  clientId: string;
  clientNom: string;
  type: 'civil' | 'penal' | 'commercial' | 'familial' | 'immobilier' | 'administratif' | 'travail';
  objet: string;
  description: string;
  dateOuverture: string;
  prochaineEcheance: string;
  statut: 'en_cours' | 'en_attente' | 'cloture' | 'urgent';
  priorite: 'normale' | 'importante' | 'urgente';
  notes: string;
}

export interface RendezVous {
  id: string;
  titre: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  clientId: string;
  clientNom: string;
  dossierId?: string;
  dossierRef?: string;
  lieu: string;
  description: string;
  type: 'consultation' | 'audience' | 'reunion_interne' | 'echeance' | 'depot_documents';
  statut: 'planifie' | 'confirme' | 'annule' | 'termine';
}

export interface Appel {
  id: string;
  appelant: string;
  telephone: string;
  date: string;
  heure: string;
  duree?: string;
  raison: string;
  priorite: 'normale' | 'importante' | 'urgente';
  statut: 'nouveau' | 'a_rappeler' | 'en_attente' | 'traite';
  clientId?: string;
  notes: string;
  actionRequise: string;
}

export interface Tache {
  id: string;
  titre: string;
  description: string;
  dateEcheance: string;
  priorite: 'normale' | 'importante' | 'urgente';
  clientId?: string;
  clientNom?: string;
  dossierId?: string;
  dossierRef?: string;
  statut: 'a_faire' | 'en_cours' | 'en_attente' | 'termine';
}

export interface Document {
  id: string;
  nom: string;
  categorie: 'contrats' | 'courriers' | 'pieces_justificatives' | 'documents_judiciaires' | 'correspondances' | 'autres';
  clientId?: string;
  clientNom?: string;
  dossierId?: string;
  dossierRef?: string;
  dateUpload: string;
  typeFichier: string;
  taille: string;
}

export interface Notification {
  id: string;
  type: 'rendez_vous' | 'tache' | 'appel' | 'echeance' | 'client' | 'rappel';
  titre: string;
  message: string;
  date: string;
  lu: boolean;
  lien?: string;
}

export interface Activite {
  id: string;
  type: 'client' | 'dossier' | 'rendez_vous' | 'document' | 'appel' | 'tache';
  description: string;
  date: string;
  clientNom?: string;
  dossierRef?: string;
}

export interface MessageIA {
  id: string;
  role: 'user' | 'assistant';
  contenu: string;
  date: string;
}

export interface CabinetSettings {
  nom: string;
  adresse: string;
  siteWeb: string;
  telephone: string;
  email: string;
  langue: string;
  fuseau: string;
  formatDate: string;
  devise: string;
  notifications: {
    rappelRendezVous: boolean;
    alerteEcheance: boolean;
    appelManque: boolean;
    rappelTache: boolean;
  };
}
