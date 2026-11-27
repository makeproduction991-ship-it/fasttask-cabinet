import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Calendar,
  CheckSquare,
  Clock,
  Info,
  PhoneCall,
  RotateCcw,
  Scale,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import { useStore } from '../store';
import type { Appel, Dossier, MessageIA, RendezVous, Tache } from '../types';

const formatDateFR = (value: string): string => {
  if (!value) return '—';
  const datePart = value.split('T')[0];
  const parts = datePart.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
};

const formatTimeFR = (value: string): string => {
  if (!value) return '';
  if (value.includes('T')) {
    const timePart = value.split('T')[1];
    if (timePart && timePart.length >= 5) {
      return timePart.slice(0, 5);
    }
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  const hours = String(parsed.getHours()).padStart(2, '0');
  const minutes = String(parsed.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

const getNowIso = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
};

const normalizeText = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const RDV_TYPE_LABELS: Record<RendezVous['type'], string> = {
  consultation: 'Consultation',
  audience: 'Audience',
  reunion_interne: 'Réunion interne',
  echeance: 'Échéance',
  depot_documents: 'Dépôt de documents',
};

const PRIORITE_LABELS: Record<Dossier['priorite'], string> = {
  normale: 'Normale',
  importante: 'Importante',
  urgente: 'Urgente',
};

const STATUT_TACHE_LABELS: Record<Tache['statut'], string> = {
  a_faire: 'À faire',
  en_cours: 'En cours',
  en_attente: 'En attente',
  termine: 'Terminée',
};

interface SuggestedQuestion {
  id: string;
  label: string;
  query: string;
  icon: 'calendar' | 'phone' | 'clock' | 'check' | 'sparkles';
}

const SUGGESTED_QUESTIONS: SuggestedQuestion[] = [
  {
    id: 'q-rdv',
    label: 'Prochains rendez-vous',
    query: 'Quels sont mes prochains rendez-vous ?',
    icon: 'calendar',
  },
  {
    id: 'q-rappel',
    label: 'Appels à rappeler',
    query: 'Quels appels sont à rappeler ?',
    icon: 'phone',
  },
  {
    id: 'q-echeances',
    label: 'Échéances des dossiers',
    query: 'Quelles sont les prochaines échéances ?',
    icon: 'clock',
  },
  {
    id: 'q-taches',
    label: 'Tâches urgentes',
    query: 'Quelles sont les tâches urgentes ?',
    icon: 'check',
  },
  {
    id: 'q-activite',
    label: 'Activité récente',
    query: "Résumer l'activité récente du cabinet",
    icon: 'sparkles',
  },
];

const createInitialMessage = (): MessageIA => ({
  id: 'msg-welcome',
  role: 'assistant',
  contenu:
    'Bonjour Maître Fatma Arfaoui. Je suis votre assistant juridique virtuel.\n\n' +
    'Je peux analyser en temps réel les données de votre cabinet :\n' +
    '• Vos prochains rendez-vous et audiences\n' +
    '• Les appels téléphoniques à rappeler\n' +
    '• Les prochaines échéances de vos dossiers\n' +
    '• Vos tâches urgentes et prioritaires\n' +
    '• Le résumé de l’activité récente\n\n' +
    'Sélectionnez une suggestion ci-dessous ou saisissez votre question.',
  date: getNowIso(),
});

const Assistant: React.FC = () => {
  const { dossiers, rendezVous, appels, taches, activites, clients } = useStore();

  const [messages, setMessages] = useState<MessageIA[]>(() => [createInitialMessage()]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const cabinetStats = useMemo(() => {
    const rdvAVenir = rendezVous.filter(
      (r) => r.statut === 'planifie' || r.statut === 'confirme'
    ).length;
    const appelsARappeler = appels.filter((a) => a.statut === 'a_rappeler').length;
    const tachesUrgentes = taches.filter(
      (t) => t.priorite === 'urgente' && t.statut !== 'termine'
    ).length;
    return { rdvAVenir, appelsARappeler, tachesUrgentes };
  }, [rendezVous, appels, taches]);

  const buildResponse = (query: string): string => {
    const q = normalizeText(query);

    if (
      q.includes('rendez-vous') ||
      q.includes('rendez vous') ||
      q.includes('rdv') ||
      q.includes('audience') ||
      q.includes('calendrier')
    ) {
      const upcoming = [...rendezVous]
        .filter((r) => r.statut === 'planifie' || r.statut === 'confirme')
        .sort((a, b) =>
          `${a.date} ${a.heureDebut}`.localeCompare(`${b.date} ${b.heureDebut}`)
        );

      if (upcoming.length === 0) {
        return 'Aucun rendez-vous à venir n’est actuellement planifié dans votre agenda.';
      }

      const lines = upcoming.slice(0, 6).map((rdv) => {
        const clientPart = rdv.clientNom ? ` — ${rdv.clientNom}` : '';
        const dossierPart = rdv.dossierRef ? ` (${rdv.dossierRef})` : '';
        const statutLabel = rdv.statut === 'confirme' ? 'Confirmé' : 'Planifié';
        return (
          `• ${formatDateFR(rdv.date)} de ${rdv.heureDebut} à ${rdv.heureFin} : ${rdv.titre}${clientPart}${dossierPart}\n` +
          `  Type : ${RDV_TYPE_LABELS[rdv.type]} | Lieu : ${rdv.lieu} | Statut : ${statutLabel}`
        );
      });

      const extra =
        upcoming.length > 6
          ? `\n\n… et ${upcoming.length - 6} autre(s) rendez-vous planifié(s).`
          : '';

      return (
        `Voici vos ${upcoming.length} prochains rendez-vous à venir :\n\n` +
        lines.join('\n\n') +
        extra
      );
    }

    if (q.includes('rappel') || q.includes('appel')) {
      const toCallBack: Appel[] = appels.filter((a) => a.statut === 'a_rappeler');
      const nouveauxAppels = appels.filter((a) => a.statut === 'nouveau');

      if (toCallBack.length === 0 && nouveauxAppels.length === 0) {
        return 'Tous les appels ont été traités. Aucun rappel en attente pour le moment.';
      }

      if (toCallBack.length === 0) {
        return (
          `Aucun appel marqué « À rappeler », mais vous avez ${nouveauxAppels.length} nouveau(x) appel(s) non traité(s) :\n\n` +
          nouveauxAppels
            .map(
              (a) =>
                `• ${a.appelant} (${a.telephone}) — ${formatDateFR(a.date)} à ${a.heure}\n  Motif : ${a.raison}`
            )
            .join('\n\n')
        );
      }

      const lines = toCallBack.map((appel) => {
        const actionPart = appel.actionRequise
          ? `\n  Action requise : ${appel.actionRequise}`
          : '';
        return (
          `• ${appel.appelant} (${appel.telephone}) — Priorité ${PRIORITE_LABELS[appel.priorite]}\n` +
          `  Reçu le ${formatDateFR(appel.date)} à ${appel.heure} : ${appel.raison}${actionPart}`
        );
      });

      const nouveauxNote =
        nouveauxAppels.length > 0
          ? `\n\nÀ noter également : ${nouveauxAppels.length} nouveau(x) appel(s) en attente de qualification.`
          : '';

      return (
        `Vous avez ${toCallBack.length} appel(s) à rappeler :\n\n` +
        lines.join('\n\n') +
        nouveauxNote
      );
    }

    if (q.includes('echeance') || q.includes('delai') || q.includes('dossier')) {
      const dossiersAvecEcheance = [...dossiers]
        .filter((d) => d.statut !== 'cloture' && Boolean(d.prochaineEcheance))
        .sort((a, b) => a.prochaineEcheance.localeCompare(b.prochaineEcheance));

      if (dossiersAvecEcheance.length === 0) {
        return 'Aucune échéance active n’est enregistrée sur vos dossiers en cours.';
      }

      const lines = dossiersAvecEcheance.slice(0, 6).map((d) => {
        const statutText =
          d.statut === 'urgent'
            ? 'Urgent'
            : d.statut === 'en_attente'
              ? 'En attente'
              : 'En cours';
        return (
          `• ${formatDateFR(d.prochaineEcheance)} — ${d.reference} (${d.clientNom})\n` +
          `  ${d.objet} | Statut : ${statutText} | Priorité : ${PRIORITE_LABELS[d.priorite]}`
        );
      });

      return (
        `Voici les prochaines échéances de vos dossiers actifs (${dossiersAvecEcheance.length}) :\n\n` +
        lines.join('\n\n')
      );
    }

    if (q.includes('tache') || q.includes('urgent')) {
      const urgentTasks = [...taches]
        .filter((t) => t.priorite === 'urgente' && t.statut !== 'termine')
        .sort((a, b) => a.dateEcheance.localeCompare(b.dateEcheance));

      const importantTasks = [...taches]
        .filter((t) => t.priorite === 'importante' && t.statut !== 'termine')
        .sort((a, b) => a.dateEcheance.localeCompare(b.dateEcheance));

      if (urgentTasks.length === 0 && importantTasks.length === 0) {
        return 'Aucune tâche urgente ou importante en suspens. Votre liste de tâches est à jour.';
      }

      if (urgentTasks.length === 0) {
        return (
          'Aucune tâche marquée « Urgente » actuellement.\n\n' +
          `Cependant, ${importantTasks.length} tâche(s) importante(s) restent à traiter :\n\n` +
          importantTasks
            .slice(0, 4)
            .map(
              (t) =>
                `• ${t.titre} — Échéance le ${formatDateFR(t.dateEcheance)} (${STATUT_TACHE_LABELS[t.statut]})`
            )
            .join('\n')
        );
      }

      const lines = urgentTasks.map((t) => {
        const refPart = t.dossierRef ? ` — Dossier ${t.dossierRef}` : '';
        const clientPart = t.clientNom ? ` (${t.clientNom})` : '';
        return (
          `• ${t.titre}${clientPart}${refPart}\n` +
          `  Échéance : ${formatDateFR(t.dateEcheance)} | Statut : ${STATUT_TACHE_LABELS[t.statut]}\n` +
          `  ${t.description}`
        );
      });

      const extraInfo =
        importantTasks.length > 0
          ? `\n\nVous avez également ${importantTasks.length} tâche(s) de priorité importante en cours.`
          : '';

      return (
        `Voici vos ${urgentTasks.length} tâche(s) urgente(s) en attente :\n\n` +
        lines.join('\n\n') +
        extraInfo
      );
    }

    if (q.includes('activite') || q.includes('recent') || q.includes('resume')) {
      const recent = [...activites]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 6);

      if (recent.length === 0) {
        return 'Aucune activité récente n’a encore été enregistrée dans le journal du cabinet.';
      }

      const lines = recent.map((act) => {
        const heure = formatTimeFR(act.date);
        const dateText = heure
          ? `${formatDateFR(act.date)} à ${heure}`
          : formatDateFR(act.date);
        const details = [act.clientNom, act.dossierRef].filter(Boolean).join(' • ');
        const suffix = details ? ` (${details})` : '';
        return `• ${dateText} — ${act.description}${suffix}`;
      });

      return (
        `Résumé des ${recent.length} dernières activités du cabinet :\n\n` +
        lines.join('\n') +
        `\n\nSynthèse actuelle : ${clients.length} client(s), ${dossiers.filter((d) => d.statut !== 'cloture').length} dossier(s) actif(s) et ${cabinetStats.rdvAVenir} rendez-vous à venir.`
      );
    }

    return (
      `Je n’ai pas identifié de requête spécifique pour « ${query.trim()} ».\n\n` +
      'En mode démonstration, je peux vous répondre immédiatement sur les sujets suivants :\n' +
      '• « rendez-vous » : lister vos prochains rendez-vous et audiences\n' +
      '• « rappel » : consulter les appels téléphoniques à rappeler\n' +
      '• « échéances » : vérifier les dates limites de vos dossiers\n' +
      '• « tâches urgentes » : afficher les tâches prioritaires en attente\n' +
      '• « activité » : obtenir un résumé de l’activité récente du cabinet\n\n' +
      'Vous pouvez aussi cliquer directement sur l’une des suggestions au-dessus de la zone de saisie.'
    );
  };

  const handleSendMessage = (rawText?: string) => {
    const text = (rawText ?? inputValue).trim();
    if (!text) return;

    const userMessage: MessageIA = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      contenu: text,
      date: getNowIso(),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!rawText) {
      setInputValue('');
    }
    setIsTyping(true);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      const assistantMessage: MessageIA = {
        id: `msg-assistant-${Date.now()}`,
        role: 'assistant',
        contenu: buildResponse(text),
        date: getNowIso(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
      setIsTyping(false);
      timerRef.current = null;
    }, 260);

    inputRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleSendMessage();
  };

  const handleResetConversation = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsTyping(false);
    setMessages([createInitialMessage()]);
    setInputValue('');
    inputRef.current?.focus();
  };

  const renderChipIcon = (icon: SuggestedQuestion['icon']) => {
    switch (icon) {
      case 'calendar':
        return <Calendar className="w-3.5 h-3.5 text-[#B99A62]" />;
      case 'phone':
        return <PhoneCall className="w-3.5 h-3.5 text-[#B99A62]" />;
      case 'clock':
        return <Clock className="w-3.5 h-3.5 text-[#B99A62]" />;
      case 'check':
        return <CheckSquare className="w-3.5 h-3.5 text-[#B99A62]" />;
      case 'sparkles':
        return <Sparkles className="w-3.5 h-3.5 text-[#B99A62]" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* En-tête de la page */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#101B2B]">Assistant IA</h1>
            <span className="badge badge-warning gap-1">
              <Sparkles className="w-3 h-3" />
              Assistant en mode démonstration
            </span>
          </div>
          <p className="text-sm text-[#7B8493] mt-1">
            Interrogez instantanément les dossiers, rendez-vous, appels et tâches du Cabinet Maître Fatma Arfaoui
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetConversation}
          className="btn-secondary self-start sm:self-auto"
        >
          <RotateCcw className="w-4 h-4" />
          Nouvelle conversation
        </button>
      </div>

      {/* Bandeau d'information mode démonstration + indicateurs rapides */}
      <div className="card px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white">
        <div className="flex items-start sm:items-center gap-2.5 text-xs text-[#7B8493]">
          <Info className="w-4 h-4 text-[#B99A62] shrink-0 mt-0.5 sm:mt-0" />
          <span>
            <strong className="text-[#202B3C] font-medium">Assistant en mode démonstration :</strong>{' '}
            les réponses sont générées localement par analyse des mots-clés sur les données actuelles du cabinet.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="badge badge-info">
            {cabinetStats.rdvAVenir} RDV à venir
          </span>
          <span className="badge badge-warning">
            {cabinetStats.appelsARappeler} à rappeler
          </span>
          <span className="badge badge-danger">
            {cabinetStats.tachesUrgentes} tâche(s) urgente(s)
          </span>
        </div>
      </div>

      {/* Interface de chat */}
      <div className="card flex flex-col h-[calc(100vh-16rem)] min-h-[520px] overflow-hidden">
        {/* En-tête du chat */}
        <div className="card-header bg-[#101B2B] text-white border-b border-[#1D2B42]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#B99A62]/20 border border-[#B99A62]/40 flex items-center justify-center">
              <Scale className="w-5 h-5 text-[#B99A62]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">
                Assistant Cabinet Maître Fatma Arfaoui
              </h2>
              <p className="text-xs text-white/65">
                Analyse en direct des données du cabinet • Tunis
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            En ligne
          </span>
        </div>

        {/* Zone des messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#F6F7F9]">
          {messages.map((message) => {
            const isUser = message.role === 'user';
            const timeLabel = formatTimeFR(message.date);

            return (
              <div
                key={message.id}
                className={`flex items-end gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-full bg-[#101B2B] text-[#B99A62] flex items-center justify-center shrink-0 shadow-sm">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 shadow-sm ${
                    isUser
                      ? 'bg-[#B99A62] text-white rounded-br-sm'
                      : 'bg-white text-[#202B3C] border border-[#E7EAF0] rounded-bl-sm'
                  }`}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-line">
                    {message.contenu}
                  </p>
                  <div
                    className={`mt-1.5 text-[11px] flex items-center gap-1 ${
                      isUser ? 'justify-end text-white/80' : 'justify-start text-[#7B8493]'
                    }`}
                  >
                    <span>{isUser ? 'Vous' : 'Assistant IA'}</span>
                    {timeLabel && <span>• {timeLabel}</span>}
                  </div>
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-full bg-[#B99A62]/15 border border-[#B99A62]/30 text-[#B99A62] flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {isTyping && (
            <div className="flex items-end gap-2.5 justify-start">
              <div className="w-8 h-8 rounded-full bg-[#101B2B] text-[#B99A62] flex items-center justify-center shrink-0 shadow-sm">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-[#E7EAF0] rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#B99A62] animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-[#B99A62]/70 animate-bounce [animation-delay:150ms]" />
                  <span className="w-2 h-2 rounded-full bg-[#B99A62]/40 animate-bounce [animation-delay:300ms]" />
                  <span className="ml-2 text-xs text-[#7B8493]">Analyse en cours...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions & saisie */}
        <div className="bg-white border-t border-[#E7EAF0] p-3 sm:p-4 space-y-3">
          {/* Chips de questions suggérées */}
          <div className="flex flex-wrap items-center gap-2">
            {SUGGESTED_QUESTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSendMessage(item.query)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#F6F7F9] hover:bg-[#B99A62]/10 text-[#202B3C] border border-[#E7EAF0] hover:border-[#B99A62]/50 transition-colors cursor-pointer"
              >
                {renderChipIcon(item.icon)}
                {item.label}
              </button>
            ))}
          </div>

          {/* Formulaire d'envoi */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Posez votre question (ex. prochains rendez-vous, rappels, échéances, tâches urgentes)..."
              className="input-field flex-1"
              aria-label="Message à l'assistant IA"
            />
            <button
              type="submit"
              disabled={!inputValue.trim()}
              className="btn-primary shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Envoyer</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Assistant;
