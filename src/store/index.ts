import { create } from 'zustand';
import type {
  Client,
  Dossier,
  RendezVous,
  Appel,
  Tache,
  Document as DocumentItem,
  Notification,
  Activite,
  CabinetSettings,
} from '../types';
import {
  clientsData,
  dossiersData,
  rendezVousData,
  appelsData,
  tachesData,
  documentsData,
  notificationsData,
  activitesData,
  cabinetSettings,
} from '../data/seed';

const generateId = (prefix = ''): string => {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 8);
  return prefix ? `${prefix}-${timestamp}-${randomPart}` : `${timestamp}-${randomPart}`;
};

const getCurrentIsoTimestamp = (): string => new Date().toISOString().slice(0, 19);

export interface StoreState {
  clients: Client[];
  dossiers: Dossier[];
  rendezVous: RendezVous[];
  appels: Appel[];
  taches: Tache[];
  documents: DocumentItem[];
  notifications: Notification[];
  activites: Activite[];
  settings: CabinetSettings;
  sidebarOpen: boolean;
  activeTab: string;

  addClient: (client: Omit<Client, 'id'>) => void;
  updateClient: (id: string, updates: Partial<Client>) => void;
  deleteClient: (id: string) => void;

  addDossier: (dossier: Omit<Dossier, 'id'>) => void;
  updateDossier: (id: string, updates: Partial<Dossier>) => void;
  deleteDossier: (id: string) => void;

  addRendezVous: (rdv: Omit<RendezVous, 'id'>) => void;
  updateRendezVous: (id: string, updates: Partial<RendezVous>) => void;
  deleteRendezVous: (id: string) => void;

  addAppel: (appel: Omit<Appel, 'id'>) => void;
  updateAppel: (id: string, updates: Partial<Appel>) => void;
  deleteAppel: (id: string) => void;

  addTache: (tache: Omit<Tache, 'id'>) => void;
  updateTache: (id: string, updates: Partial<Tache>) => void;
  deleteTache: (id: string) => void;

  addDocument: (document: Omit<DocumentItem, 'id'>) => void;
  updateDocument: (id: string, updates: Partial<DocumentItem>) => void;
  deleteDocument: (id: string) => void;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (
    notification: Omit<Notification, 'id' | 'date' | 'lu'> & { date?: string; lu?: boolean }
  ) => void;

  updateSettings: (updates: Partial<CabinetSettings>) => void;
  toggleSidebar: () => void;
  setActiveTab: (tab: string) => void;
  addActivite: (activite: Omit<Activite, 'id' | 'date'> & { date?: string }) => void;
}

export const useStore = create<StoreState>()((set) => ({
  clients: clientsData,
  dossiers: dossiersData,
  rendezVous: rendezVousData,
  appels: appelsData,
  taches: tachesData,
  documents: documentsData,
  notifications: notificationsData,
  activites: activitesData,
  settings: cabinetSettings,
  sidebarOpen: typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  activeTab: 'dashboard',

  addClient: (client) =>
    set((state) => {
      const nouveauClient: Client = {
        ...client,
        id: generateId('c'),
      };
      const nomComplet = client.prenom ? `${client.prenom} ${client.nom}` : client.nom;
      const nouvelleActivite: Activite = {
        id: generateId('act'),
        type: 'client',
        description: `Nouveau client ajouté : ${nomComplet}`,
        date: getCurrentIsoTimestamp(),
        clientNom: nomComplet,
      };
      return {
        clients: [nouveauClient, ...state.clients],
        activites: [nouvelleActivite, ...state.activites],
      };
    }),

  updateClient: (id, updates) =>
    set((state) => ({
      clients: state.clients.map((client) =>
        client.id === id ? { ...client, ...updates } : client
      ),
    })),

  deleteClient: (id) =>
    set((state) => ({
      clients: state.clients.filter((client) => client.id !== id),
    })),

  addDossier: (dossier) =>
    set((state) => {
      const nouveauDossier: Dossier = {
        ...dossier,
        id: generateId('d'),
      };
      const nouvelleActivite: Activite = {
        id: generateId('act'),
        type: 'dossier',
        description: `Nouveau dossier ouvert : ${dossier.reference}`,
        date: getCurrentIsoTimestamp(),
        clientNom: dossier.clientNom,
        dossierRef: dossier.reference,
      };
      return {
        dossiers: [nouveauDossier, ...state.dossiers],
        clients: state.clients.map((client) =>
          client.id === dossier.clientId
            ? { ...client, nombreDossiers: client.nombreDossiers + 1 }
            : client
        ),
        activites: [nouvelleActivite, ...state.activites],
      };
    }),

  updateDossier: (id, updates) =>
    set((state) => ({
      dossiers: state.dossiers.map((dossier) =>
        dossier.id === id ? { ...dossier, ...updates } : dossier
      ),
    })),

  deleteDossier: (id) =>
    set((state) => {
      const target = state.dossiers.find((d) => d.id === id);
      return {
        dossiers: state.dossiers.filter((dossier) => dossier.id !== id),
        clients: target
          ? state.clients.map((client) =>
              client.id === target.clientId
                ? { ...client, nombreDossiers: Math.max(0, client.nombreDossiers - 1) }
                : client
            )
          : state.clients,
      };
    }),

  addRendezVous: (rdv) =>
    set((state) => {
      const nouveauRdv: RendezVous = {
        ...rdv,
        id: generateId('rv'),
      };
      const nouvelleActivite: Activite = {
        id: generateId('act'),
        type: 'rendez_vous',
        description: `Rendez-vous planifié : ${rdv.titre}`,
        date: getCurrentIsoTimestamp(),
        clientNom: rdv.clientNom || undefined,
        dossierRef: rdv.dossierRef,
      };
      return {
        rendezVous: [nouveauRdv, ...state.rendezVous],
        activites: [nouvelleActivite, ...state.activites],
      };
    }),

  updateRendezVous: (id, updates) =>
    set((state) => ({
      rendezVous: state.rendezVous.map((rdv) =>
        rdv.id === id ? { ...rdv, ...updates } : rdv
      ),
    })),

  deleteRendezVous: (id) =>
    set((state) => ({
      rendezVous: state.rendezVous.filter((rdv) => rdv.id !== id),
    })),

  addAppel: (appel) =>
    set((state) => {
      const nouvelAppel: Appel = {
        ...appel,
        id: generateId('a'),
      };
      const nouvelleActivite: Activite = {
        id: generateId('act'),
        type: 'appel',
        description: `Appel enregistré : ${appel.appelant}`,
        date: getCurrentIsoTimestamp(),
        clientNom: appel.appelant,
      };
      return {
        appels: [nouvelAppel, ...state.appels],
        activites: [nouvelleActivite, ...state.activites],
      };
    }),

  updateAppel: (id, updates) =>
    set((state) => ({
      appels: state.appels.map((appel) =>
        appel.id === id ? { ...appel, ...updates } : appel
      ),
    })),

  deleteAppel: (id) =>
    set((state) => ({
      appels: state.appels.filter((appel) => appel.id !== id),
    })),

  addTache: (tache) =>
    set((state) => {
      const nouvelleTache: Tache = {
        ...tache,
        id: generateId('t'),
      };
      const nouvelleActivite: Activite = {
        id: generateId('act'),
        type: 'tache',
        description: `Nouvelle tâche créée : ${tache.titre}`,
        date: getCurrentIsoTimestamp(),
        clientNom: tache.clientNom,
        dossierRef: tache.dossierRef,
      };
      return {
        taches: [nouvelleTache, ...state.taches],
        activites: [nouvelleActivite, ...state.activites],
      };
    }),

  updateTache: (id, updates) =>
    set((state) => ({
      taches: state.taches.map((tache) =>
        tache.id === id ? { ...tache, ...updates } : tache
      ),
    })),

  deleteTache: (id) =>
    set((state) => ({
      taches: state.taches.filter((tache) => tache.id !== id),
    })),

  addDocument: (document) =>
    set((state) => {
      const nouveauDocument: DocumentItem = {
        ...document,
        id: generateId('doc'),
      };
      const nouvelleActivite: Activite = {
        id: generateId('act'),
        type: 'document',
        description: `Document ajouté : ${document.nom}`,
        date: getCurrentIsoTimestamp(),
        clientNom: document.clientNom,
        dossierRef: document.dossierRef,
      };
      return {
        documents: [nouveauDocument, ...state.documents],
        activites: [nouvelleActivite, ...state.activites],
      };
    }),

  updateDocument: (id, updates) =>
    set((state) => ({
      documents: state.documents.map((doc) =>
        doc.id === id ? { ...doc, ...updates } : doc
      ),
    })),

  deleteDocument: (id) =>
    set((state) => ({
      documents: state.documents.filter((doc) => doc.id !== id),
    })),

  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((notif) =>
        notif.id === id ? { ...notif, lu: true } : notif
      ),
    })),

  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((notif) => ({ ...notif, lu: true })),
    })),

  addNotification: (notification) =>
    set((state) => {
      const nouvelleNotification: Notification = {
        ...notification,
        id: generateId('n'),
        date: notification.date ?? getCurrentIsoTimestamp(),
        lu: notification.lu ?? false,
      };
      return {
        notifications: [nouvelleNotification, ...state.notifications],
      };
    }),

  updateSettings: (updates) =>
    set((state) => ({
      settings: {
        ...state.settings,
        ...updates,
        notifications: {
          ...state.settings.notifications,
          ...(updates.notifications ?? {}),
        },
      },
    })),

  toggleSidebar: () =>
    set((state) => ({
      sidebarOpen: !state.sidebarOpen,
    })),

  setActiveTab: (tab) =>
    set({
      activeTab: tab,
    }),

  addActivite: (activite) =>
    set((state) => {
      const nouvelleActivite: Activite = {
        ...activite,
        id: generateId('act'),
        date: activite.date ?? getCurrentIsoTimestamp(),
      };
      return {
        activites: [nouvelleActivite, ...state.activites],
      };
    }),
}));
