import { Component, ReactNode } from 'react';

/** Filet de sécurité : une erreur d'affichage laisse un message et un bouton, jamais une page noire. */
export class CrashScreen extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <main role="alert" data-testid="crash-screen" className="flex min-h-dvh flex-col items-center justify-center bg-[#18120E] p-6 text-center text-[#F3E9D8]">
        <h1 className="font-display text-2xl font-extrabold">Le jeu s’est arrêté</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#C9B59C]">
          Votre progression est gardée. Rechargez la page pour reprendre. Si cela recommence, signalez-nous le message ci-dessous.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 min-h-[48px] cursor-pointer rounded-lg bg-[#E6A229] px-6 font-display text-base font-extrabold text-[#1E130D] hover:bg-[#F3B43D]"
        >
          Recharger
        </button>
        <code className="mt-6 max-w-sm select-all break-words text-xs text-[#A8957D]">{String(error.message || error).slice(0, 200)}</code>
      </main>
    );
  }
}
