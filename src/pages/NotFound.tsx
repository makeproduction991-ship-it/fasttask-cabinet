import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import EmptyState from '../components/shared/EmptyState';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="card">
      <EmptyState
        icon={Compass}
        title="Page introuvable"
        description="La page demandée n'existe pas ou a été déplacée. Retournez au tableau de bord pour continuer."
        actionLabel="Retour au tableau de bord"
        onAction={() => navigate('/')}
      />
      <div className="flex justify-center pb-6 text-xs text-[#7B8493]">
        <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
        Erreur 404
      </div>
    </div>
  );
}
