import { CircleAlert } from 'lucide-react';
import { Component, type ReactNode } from 'react';
import { translate } from '../../i18n';
import { getState } from '../../store/store';

interface State {
  error: Error | null;
}

/** Keeps one broken page from taking down the whole app. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('[KOSTS] Page error:', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const lang = getState().settings.language;
    return (
      <div role="alert" className="mx-auto max-w-md py-20 text-center">
        <CircleAlert className="mx-auto mb-4 text-negative" size={32} aria-hidden />
        <h1 className="text-xl font-semibold">{translate(lang, 'errors.pageCrashed')}</h1>
        <p className="mt-2 text-sm text-muted">{translate(lang, 'errors.pageCrashedHelp')}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 inline-flex h-10 items-center rounded-xl bg-carbon px-4 text-sm font-medium text-white"
        >
          {translate(lang, 'errors.reload')}
        </button>
      </div>
    );
  }
}
