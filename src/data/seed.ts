import type { Client, Dossier, RendezVous, Appel, Tache, Document, Notification, Activite, CabinetSettings } from '../types';

export const cabinetSettings: CabinetSettings = {
  nom: 'Cabinet Maître Fatma Arfaoui',
  adresse: 'International City Center, Tour des Bureaux, 5ème étage, Bureau N° B06, Centre Urbain Nord, Tunis, Tunisia.',
  siteWeb: 'https://www.avocat-arfaouifatma.com/',
  telephone: '+216 71 000 000',
  email: 'contact@avocat-arfaouifatma.com',
  langue: 'Français',
  fuseau: 'Africa/Tunis (GMT+1)',
  formatDate: 'JJ/MM/AAAA',
  devise: 'TND (Dinar tunisien)',
  notifications: {
    rappelRendezVous: true,
    alerteEcheance: true,
    appelManque: true,
    rappelTache: true,
  },
};

export const clientsData: Client[] = [
  {
    id: 'c1', nom: 'Ben Ali', prenom: 'Mohamed', telephone: '+216 71 234 567',
    email: 'mohamed.benali@email.tn', adresse: 'Rue de la Liberté, Tunis',
    type: 'particulier', nombreDossiers: 3, dernierContact: '2026-11-24',
    statut: 'actif', dateInscription: '2025-03-15', notes: 'Client fidèle depuis 2025.',
  },
  {
    id: 'c2', nom: 'Trabelsi', prenom: 'Amira', telephone: '+216 98 765 432',
    email: 'amira.trabelsi@gmail.com', adresse: 'Avenue Habib Bourguiba, Sousse',
    type: 'particulier', nombreDossiers: 1, dernierContact: '2026-11-22',
    statut: 'actif', dateInscription: '2026-06-10', notes: '',
  },
  {
    id: 'c3', nom: 'Société Méditerranée Import', prenom: '', telephone: '+216 71 890 123',
    email: 'contact@med-import.tn', adresse: 'Zone Industrielle, La Marsa',
    type: 'entreprise', nombreDossiers: 5, dernierContact: '2026-11-23',
    statut: 'actif', dateInscription: '2024-11-20', notes: 'Contrat cadre en cours.',
  },
  {
    id: 'c4', nom: 'Hamdi', prenom: 'Fatma', telephone: '+216 55 123 789',
    email: 'fatma.hamdi@outlook.com', adresse: 'Rue Ibn Khaldoun, Sfax',
    type: 'particulier', nombreDossiers: 2, dernierContact: '2026-11-20',
    statut: 'actif', dateInscription: '2026-01-08', notes: 'Dossier familial sensible.',
  },
  {
    id: 'c5', nom: 'Association Espoir', prenom: '', telephone: '+216 71 456 789',
    email: 'info@espoir-tn.org', adresse: 'Centre Urbain Nord, Tunis',
    type: 'association', nombreDossiers: 1, dernierContact: '2026-11-18',
    statut: 'actif', dateInscription: '2026-08-25', notes: 'ONG locale — dossier subventions.',
  },
  {
    id: 'c6', nom: 'Gharbi', prenom: 'Youssef', telephone: '+216 22 567 890',
    email: 'youssef.gharbi@email.tn', adresse: 'Rue de Marseille, Tunis',
    type: 'particulier', nombreDossiers: 1, dernierContact: '2026-10-15',
    statut: 'inactif', dateInscription: '2025-07-12', notes: 'Dossier clôturé.',
  },
  {
    id: 'c7', nom: 'Groupe Carthage Développement', prenom: '', telephone: '+216 71 333 444',
    email: 'juridique@carthage-dev.tn', adresse: 'Les Berges du Lac, Tunis',
    type: 'entreprise', nombreDossiers: 4, dernierContact: '2026-11-24',
    statut: 'actif', dateInscription: '2024-05-03', notes: 'Client premium — promotion immobilière.',
  },
  {
    id: 'c8', nom: 'Mansouri', prenom: 'Leila', telephone: '+216 50 111 222',
    email: 'leila.mansouri@gmail.com', adresse: 'Avenue de la République, Bizerte',
    type: 'particulier', nombreDossiers: 1, dernierContact: '2026-11-21',
    statut: 'prospect', dateInscription: '2026-11-15', notes: 'Premier rendez-vous prévu.',
  },
  {
    id: 'c9', nom: 'Bouzid', prenom: 'Karim', telephone: '+216 97 888 999',
    email: 'karim.bouzid@hotmail.com', adresse: 'Rue de Carthage, Ariana',
    type: 'particulier', nombreDossiers: 2, dernierContact: '2026-11-19',
    statut: 'actif', dateInscription: '2025-12-01', notes: '',
  },
  {
    id: 'c10', nom: 'Municipalité de La Marsa', prenom: '', telephone: '+216 71 777 888',
    email: 'admin@lamarsa.gov.tn', adresse: 'Avenue de la Plage, La Marsa',
    type: 'administration', nombreDossiers: 2, dernierContact: '2026-11-17',
    statut: 'actif', dateInscription: '2026-02-14', notes: 'Contentieux administratif.',
  },
];

export const dossiersData: Dossier[] = [
  {
    id: 'd1', reference: 'DOS-2026-001', clientId: 'c1', clientNom: 'Mohamed Ben Ali',
    type: 'immobilier', objet: 'Litige vente immobilière — Terrain Hammamet',
    description: 'Contestation de la vente d\'un terrain situé à Hammamet. Le client conteste la validité de l\'acte de vente.',
    dateOuverture: '2026-01-15', prochaineEcheance: '2026-12-05',
    statut: 'en_cours', priorite: 'importante', notes: 'Audience prévue en décembre.',
  },
  {
    id: 'd2', reference: 'DOS-2026-002', clientId: 'c3', clientNom: 'Société Méditerranée Import',
    type: 'commercial', objet: 'Recouvrement de créances — Factures impayées',
    description: 'Recouvrement de créances pour un montant total de 85 000 TND contre la société Delta Distribution.',
    dateOuverture: '2026-02-20', prochaineEcheance: '2026-11-28',
    statut: 'urgent', priorite: 'urgente', notes: 'Mise en demeure envoyée le 15/10.',
  },
  {
    id: 'd3', reference: 'DOS-2026-003', clientId: 'c4', clientNom: 'Fatma Hamdi',
    type: 'familial', objet: 'Procédure de divorce — Garde des enfants',
    description: 'Procédure de divorce par consentement mutuel avec arrangements pour la garde des enfants.',
    dateOuverture: '2026-04-10', prochaineEcheance: '2026-12-15',
    statut: 'en_cours', priorite: 'importante', notes: 'Médiation en cours.',
  },
  {
    id: 'd4', reference: 'DOS-2026-004', clientId: 'c7', clientNom: 'Groupe Carthage Développement',
    type: 'immobilier', objet: 'Rédaction contrats de vente — Résidence Les Oliviers',
    description: 'Rédaction et vérification de 12 contrats de vente pour le projet immobilier Les Oliviers.',
    dateOuverture: '2026-06-01', prochaineEcheance: '2026-11-30',
    statut: 'en_cours', priorite: 'normale', notes: '8 contrats finalisés, 4 en cours.',
  },
  {
    id: 'd5', reference: 'DOS-2026-005', clientId: 'c2', clientNom: 'Amira Trabelsi',
    type: 'travail', objet: 'Licenciement abusif — Contestation',
    description: 'Contestation d\'un licenciement considéré comme abusif. Demande de réintégration et indemnités.',
    dateOuverture: '2026-07-22', prochaineEcheance: '2026-12-10',
    statut: 'en_attente', priorite: 'normale', notes: 'En attente de documents supplémentaires.',
  },
  {
    id: 'd6', reference: 'DOS-2026-006', clientId: 'c10', clientNom: 'Municipalité de La Marsa',
    type: 'administratif', objet: 'Contentieux permis de construire',
    description: 'Recours contre une décision de refus de permis de construire.',
    dateOuverture: '2026-09-05', prochaineEcheance: '2027-01-20',
    statut: 'en_cours', priorite: 'normale', notes: 'Dossier en cours d\'instruction.',
  },
  {
    id: 'd7', reference: 'DOS-2025-012', clientId: 'c6', clientNom: 'Youssef Gharbi',
    type: 'penal', objet: 'Défense — Affaire de diffamation',
    description: 'Défense du client dans une affaire de diffamation en ligne.',
    dateOuverture: '2025-08-10', prochaineEcheance: '',
    statut: 'cloture', priorite: 'normale', notes: 'Affaire classée — acquittement.',
  },
  {
    id: 'd8', reference: 'DOS-2026-007', clientId: 'c9', clientNom: 'Karim Bouzid',
    type: 'civil', objet: 'Indemnisation accident de la route',
    description: 'Demande d\'indemnisation suite à un accident de la route causé par un tiers.',
    dateOuverture: '2026-10-01', prochaineEcheance: '2026-12-20',
    statut: 'en_cours', priorite: 'importante', notes: 'Expertise médicale programmée.',
  },
  {
    id: 'd9', reference: 'DOS-2026-008', clientId: 'c5', clientNom: 'Association Espoir',
    type: 'administratif', objet: 'Statuts et conformité juridique',
    description: 'Mise à jour des statuts de l\'association et vérification de la conformité juridique.',
    dateOuverture: '2026-09-15', prochaineEcheance: '2026-12-01',
    statut: 'en_attente', priorite: 'normale', notes: '',
  },
];

export const rendezVousData: RendezVous[] = [
  {
    id: 'rv1', titre: 'Consultation initiale', date: '2026-11-25',
    heureDebut: '09:00', heureFin: '10:00', clientId: 'c8', clientNom: 'Leila Mansouri',
    lieu: 'Cabinet — Bureau B06', description: 'Première consultation — évaluation du dossier.',
    type: 'consultation', statut: 'confirme',
  },
  {
    id: 'rv2', titre: 'Audience tribunal', date: '2026-11-25',
    heureDebut: '11:00', heureFin: '12:30', clientId: 'c1', clientNom: 'Mohamed Ben Ali',
    dossierId: 'd1', dossierRef: 'DOS-2026-001',
    lieu: 'Tribunal de Première Instance, Tunis', description: 'Audience préliminaire — litige immobilier.',
    type: 'audience', statut: 'confirme',
  },
  {
    id: 'rv3', titre: 'Suivi dossier créances', date: '2026-11-25',
    heureDebut: '14:30', heureFin: '15:30', clientId: 'c3', clientNom: 'Société Méditerranée Import',
    dossierId: 'd2', dossierRef: 'DOS-2026-002',
    lieu: 'Cabinet — Bureau B06', description: 'Point d\'avancement recouvrement de créances.',
    type: 'consultation', statut: 'planifie',
  },
  {
    id: 'rv4', titre: 'Réunion interne — Planning', date: '2026-11-26',
    heureDebut: '09:00', heureFin: '09:45', clientId: '', clientNom: '',
    lieu: 'Cabinet — Salle de réunion', description: 'Revue hebdomadaire des dossiers en cours.',
    type: 'reunion_interne', statut: 'planifie',
  },
  {
    id: 'rv5', titre: 'Médiation divorce', date: '2026-11-27',
    heureDebut: '10:00', heureFin: '12:00', clientId: 'c4', clientNom: 'Fatma Hamdi',
    dossierId: 'd3', dossierRef: 'DOS-2026-003',
    lieu: 'Centre de médiation, Tunis', description: 'Séance de médiation pour la garde des enfants.',
    type: 'consultation', statut: 'confirme',
  },
  {
    id: 'rv6', titre: 'Dépôt conclusions', date: '2026-11-28',
    heureDebut: '08:30', heureFin: '09:30', clientId: 'c2', clientNom: 'Amira Trabelsi',
    dossierId: 'd5', dossierRef: 'DOS-2026-005',
    lieu: 'Tribunal du travail, Tunis', description: 'Dépôt des conclusions pour le dossier licenciement.',
    type: 'depot_documents', statut: 'planifie',
  },
  {
    id: 'rv7', titre: 'Signature contrats', date: '2026-11-30',
    heureDebut: '14:00', heureFin: '16:00', clientId: 'c7', clientNom: 'Groupe Carthage Développement',
    dossierId: 'd4', dossierRef: 'DOS-2026-004',
    lieu: 'Siège Carthage Développement, Les Berges du Lac',
    description: 'Signature de 4 contrats de vente — Résidence Les Oliviers.',
    type: 'consultation', statut: 'planifie',
  },
  {
    id: 'rv8', titre: 'Consultation créances', date: '2026-12-02',
    heureDebut: '10:00', heureFin: '11:00', clientId: 'c3', clientNom: 'Société Méditerranée Import',
    dossierId: 'd2', dossierRef: 'DOS-2026-002',
    lieu: 'Cabinet — Bureau B06', description: 'Suivi dossier créances après mise en demeure.',
    type: 'consultation', statut: 'planifie',
  },
];

export const appelsData: Appel[] = [
  {
    id: 'a1', appelant: 'Mohamed Ben Ali', telephone: '+216 71 234 567',
    date: '2026-11-24', heure: '16:45', duree: '—', raison: 'Demande de mise à jour sur l\'audience',
    priorite: 'importante', statut: 'a_rappeler', clientId: 'c1',
    notes: 'Client anxieux — souhaite un point avant l\'audience.', actionRequise: 'Rappeler avant l\'audience de demain',
  },
  {
    id: 'a2', appelant: 'Numéro inconnu', telephone: '+216 50 999 888',
    date: '2026-11-24', heure: '15:20', raison: 'Demande de rendez-vous — litige locatif',
    priorite: 'normale', statut: 'nouveau',
    notes: '', actionRequise: 'Rappeler pour évaluer le dossier',
  },
  {
    id: 'a3', appelant: 'Karim Bouzid', telephone: '+216 97 888 999',
    date: '2026-11-24', heure: '14:00', duree: '2 min', raison: 'Question sur les résultats de l\'expertise médicale',
    priorite: 'normale', statut: 'traite', clientId: 'c9',
    notes: 'Rappelé à 17h — expertise prévue le 20/12.', actionRequise: '',
  },
  {
    id: 'a4', appelant: 'Secrétariat Tribunal', telephone: '+216 71 555 666',
    date: '2026-11-23', heure: '11:30', raison: 'Report audience — Dossier DOS-2026-006',
    priorite: 'urgente', statut: 'a_rappeler',
    notes: 'Audience reportée — nouvelle date à confirmer.', actionRequise: 'Confirmer nouvelle date d\'audience',
  },
  {
    id: 'a5', appelant: 'Leila Mansouri', telephone: '+216 50 111 222',
    date: '2026-11-23', heure: '09:15', raison: 'Confirmation rendez-vous du 25/11',
    priorite: 'normale', statut: 'traite', clientId: 'c8',
    notes: 'RDV confirmé.', actionRequise: '',
  },
  {
    id: 'a6', appelant: 'Directeur Carthage Développement', telephone: '+216 71 333 444',
    date: '2026-11-22', heure: '17:00', duree: '5 min', raison: 'Urgence — clause contractuelle à modifier',
    priorite: 'urgente', statut: 'en_attente', clientId: 'c7',
    notes: 'Modification clause résolutoire — contrat n°8.', actionRequise: 'Vérifier clause et rappeler',
  },
  {
    id: 'a7', appelant: 'Amira Trabelsi', telephone: '+216 98 765 432',
    date: '2026-11-22', heure: '10:45', raison: 'Envoi documents complémentaires',
    priorite: 'normale', statut: 'traite', clientId: 'c2',
    notes: 'Documents reçus par email.', actionRequise: '',
  },
];

export const tachesData: Tache[] = [
  {
    id: 't1', titre: 'Préparer conclusions audience Ben Ali',
    description: 'Finaliser les conclusions pour l\'audience du 05/12 — dossier immobilier.',
    dateEcheance: '2026-12-03', priorite: 'importante',
    clientId: 'c1', clientNom: 'Mohamed Ben Ali', dossierId: 'd1', dossierRef: 'DOS-2026-001',
    statut: 'en_cours',
  },
  {
    id: 't2', titre: 'Rappeler Mohamed Ben Ali',
    description: 'Rappeler le client pour faire le point avant l\'audience.',
    dateEcheance: '2026-11-25', priorite: 'importante',
    clientId: 'c1', clientNom: 'Mohamed Ben Ali', dossierId: 'd1', dossierRef: 'DOS-2026-001',
    statut: 'a_faire',
  },
  {
    id: 't3', titre: 'Vérifier clause contrat Carthage',
    description: 'Vérifier la clause résolutoire du contrat n°8 — Résidence Les Oliviers.',
    dateEcheance: '2026-11-26', priorite: 'urgente',
    clientId: 'c7', clientNom: 'Groupe Carthage Développement', dossierId: 'd4', dossierRef: 'DOS-2026-004',
    statut: 'a_faire',
  },
  {
    id: 't4', titre: 'Envoyer mise en demeure finale',
    description: 'Rédiger et envoyer la mise en demeure finale pour le recouvrement de créances.',
    dateEcheance: '2026-11-27', priorite: 'urgente',
    clientId: 'c3', clientNom: 'Société Méditerranée Import', dossierId: 'd2', dossierRef: 'DOS-2026-002',
    statut: 'a_faire',
  },
  {
    id: 't5', titre: 'Préparer dossier médiation Hamdi',
    description: 'Préparer les documents pour la séance de médiation du 27/11.',
    dateEcheance: '2026-11-26', priorite: 'importante',
    clientId: 'c4', clientNom: 'Fatma Hamdi', dossierId: 'd3', dossierRef: 'DOS-2026-003',
    statut: 'en_cours',
  },
  {
    id: 't6', titre: 'Réviser statuts Association Espoir',
    description: 'Finaliser la révision des statuts de l\'association.',
    dateEcheance: '2026-12-01', priorite: 'normale',
    clientId: 'c5', clientNom: 'Association Espoir', dossierId: 'd9', dossierRef: 'DOS-2026-008',
    statut: 'en_attente',
  },
  {
    id: 't7', titre: 'Rédiger conclusions licenciement Trabelsi',
    description: 'Rédiger les conclusions pour le dossier licenciement abusif.',
    dateEcheance: '2026-11-28', priorite: 'normale',
    clientId: 'c2', clientNom: 'Amira Trabelsi', dossierId: 'd5', dossierRef: 'DOS-2026-005',
    statut: 'a_faire',
  },
  {
    id: 't8', titre: 'Archiver dossier Gharbi',
    description: 'Archiver le dossier clôturé — affaire de diffamation.',
    dateEcheance: '2026-12-15', priorite: 'normale',
    clientId: 'c6', clientNom: 'Youssef Gharbi', dossierId: 'd7', dossierRef: 'DOS-2025-012',
    statut: 'a_faire',
  },
];

export const documentsData: Document[] = [
  {
    id: 'doc1', nom: 'Acte de vente — Terrain Hammamet.pdf', categorie: 'documents_judiciaires',
    clientId: 'c1', clientNom: 'Mohamed Ben Ali', dossierId: 'd1', dossierRef: 'DOS-2026-001',
    dateUpload: '2026-01-20', typeFichier: 'PDF', taille: '2.4 Mo',
  },
  {
    id: 'doc2', nom: 'Mise en demeure — Delta Distribution.pdf', categorie: 'courriers',
    clientId: 'c3', clientNom: 'Société Méditerranée Import', dossierId: 'd2', dossierRef: 'DOS-2026-002',
    dateUpload: '2026-10-15', typeFichier: 'PDF', taille: '890 Ko',
  },
  {
    id: 'doc3', nom: 'Convention de divorce — Projet.docx', categorie: 'contrats',
    clientId: 'c4', clientNom: 'Fatma Hamdi', dossierId: 'd3', dossierRef: 'DOS-2026-003',
    dateUpload: '2026-05-12', typeFichier: 'DOCX', taille: '1.1 Mo',
  },
  {
    id: 'doc4', nom: 'Contrat vente n°5 — Les Oliviers.pdf', categorie: 'contrats',
    clientId: 'c7', clientNom: 'Groupe Carthage Développement', dossierId: 'd4', dossierRef: 'DOS-2026-004',
    dateUpload: '2026-08-20', typeFichier: 'PDF', taille: '3.2 Mo',
  },
  {
    id: 'doc5', nom: 'Lettre de licenciement — Trabelsi.pdf', categorie: 'pieces_justificatives',
    clientId: 'c2', clientNom: 'Amira Trabelsi', dossierId: 'd5', dossierRef: 'DOS-2026-005',
    dateUpload: '2026-07-25', typeFichier: 'PDF', taille: '450 Ko',
  },
  {
    id: 'doc6', nom: 'Rapport expertise médicale — Bouzid.pdf', categorie: 'pieces_justificatives',
    clientId: 'c9', clientNom: 'Karim Bouzid', dossierId: 'd8', dossierRef: 'DOS-2026-007',
    dateUpload: '2026-11-10', typeFichier: 'PDF', taille: '1.8 Mo',
  },
  {
    id: 'doc7', nom: 'Statuts Association Espoir — V2.pdf', categorie: 'contrats',
    clientId: 'c5', clientNom: 'Association Espoir', dossierId: 'd9', dossierRef: 'DOS-2026-008',
    dateUpload: '2026-09-20', typeFichier: 'PDF', taille: '720 Ko',
  },
  {
    id: 'doc8', nom: 'Correspondance tribunal — Permis construire.pdf', categorie: 'correspondances',
    clientId: 'c10', clientNom: 'Municipalité de La Marsa', dossierId: 'd6', dossierRef: 'DOS-2026-006',
    dateUpload: '2026-10-01', typeFichier: 'PDF', taille: '550 Ko',
  },
];

export const notificationsData: Notification[] = [
  {
    id: 'n1', type: 'rendez_vous', titre: 'Rendez-vous dans 1 heure',
    message: 'Consultation avec Leila Mansouri à 09:00 — Cabinet Bureau B06.',
    date: '2026-11-25T08:00:00', lu: false, lien: '/calendrier',
  },
  {
    id: 'n2', type: 'tache', titre: 'Tâche urgente en retard',
    message: 'Vérifier clause contrat Carthage — échéance dépassée.',
    date: '2026-11-25T07:00:00', lu: false, lien: '/taches',
  },
  {
    id: 'n3', type: 'appel', titre: '2 appels manqués',
    message: 'Appels de Mohamed Ben Ali et d\'un numéro inconnu hier.',
    date: '2026-11-24T18:00:00', lu: false, lien: '/appels',
  },
  {
    id: 'n4', type: 'echeance', titre: 'Échéance proche',
    message: 'Dossier DOS-2026-002 — Échéance le 28/11/2026.',
    date: '2026-11-24T09:00:00', lu: true, lien: '/dossiers',
  },
  {
    id: 'n5', type: 'client', titre: 'Nouveau prospect',
    message: 'Leila Mansouri ajoutée comme prospect — Premier RDV le 25/11.',
    date: '2026-11-15T14:00:00', lu: true, lien: '/clients',
  },
  {
    id: 'n6', type: 'rappel', titre: 'Rappel de suivi',
    message: 'Rappeler le secrétariat du tribunal pour confirmer la nouvelle date d\'audience.',
    date: '2026-11-24T10:00:00', lu: false, lien: '/appels',
  },
];

export const activitesData: Activite[] = [
  {
    id: 'act1', type: 'client', description: 'Nouveau prospect enregistré',
    date: '2026-11-24T16:30:00', clientNom: 'Leila Mansouri',
  },
  {
    id: 'act2', type: 'appel', description: 'Appel manqué — demande de mise à jour',
    date: '2026-11-24T16:45:00', clientNom: 'Mohamed Ben Ali',
  },
  {
    id: 'act3', type: 'document', description: 'Rapport d\'expertise médicale téléversé',
    date: '2026-11-24T14:20:00', clientNom: 'Karim Bouzid', dossierRef: 'DOS-2026-007',
  },
  {
    id: 'act4', type: 'rendez_vous', description: 'Rendez-vous planifié — Consultation initiale',
    date: '2026-11-24T11:00:00', clientNom: 'Leila Mansouri',
  },
  {
    id: 'act5', type: 'dossier', description: 'Mise à jour du statut du dossier',
    date: '2026-11-23T17:15:00', dossierRef: 'DOS-2026-002', clientNom: 'Société Méditerranée Import',
  },
  {
    id: 'act6', type: 'tache', description: 'Tâche terminée — Envoi documents',
    date: '2026-11-23T15:00:00', clientNom: 'Amira Trabelsi', dossierRef: 'DOS-2026-005',
  },
  {
    id: 'act7', type: 'rendez_vous', description: 'Rendez-vous terminé — Suivi dossier',
    date: '2026-11-22T16:00:00', clientNom: 'Groupe Carthage Développement',
  },
  {
    id: 'act8', type: 'client', description: 'Fiche client mise à jour',
    date: '2026-11-22T10:30:00', clientNom: 'Fatma Hamdi',
  },
];
