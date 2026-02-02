import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './UI';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false
    };
  }

  static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-6 text-center bg-gray-50 rounded-2xl border border-gray-100 m-4">
          <div className="bg-red-50 p-4 rounded-full mb-4">
            <AlertTriangle className="text-red-500" size={32} />
          </div>
          <h2 className="text-lg font-bold text-graphite mb-2">Ops! Algo deu errado.</h2>
          <p className="text-sm text-gray-500 mb-6">Não foi possível carregar esta seção. Tente recarregar a página.</p>
          <Button 
            variant="outline" 
            onClick={() => window.location.reload()}
            className="flex items-center gap-2"
          >
            <RefreshCw size={16} /> Recarregar Aplicação
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;