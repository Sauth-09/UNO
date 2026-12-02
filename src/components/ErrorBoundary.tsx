import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Beklenmeyen bir hata oluştu.',
    };
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-stone-100 text-stone-900">
          <div className="max-w-md w-full rounded-xl border border-stone-300 bg-white p-6 shadow-sm">
            <h1 className="font-display text-xl font-bold mb-2">Bir Sorun Oluştu</h1>
            <p className="text-sm text-stone-600 mb-4 leading-relaxed">
              Uygulama çalışırken beklenmeyen bir durumla karşılaşıldı. Sayfayı yenileyerek devam edebilirsiniz.
            </p>
            <p className="text-xs font-mono-tabular bg-stone-100 border border-stone-200 rounded-lg p-3 text-stone-700 mb-5 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-2.5 px-4 rounded-lg bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
            >
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
