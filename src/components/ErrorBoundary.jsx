import React from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Uncaught error:", error, errorInfo);
        this.setState({ errorInfo });
    }

    handleReload = () => {
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex flex-col items-center justify-center h-screen w-screen bg-slate-950 text-white p-8 text-center">
                    <div className="w-20 h-20 bg-red-500/20 rounded-3xl flex items-center justify-center mb-6 text-red-500">
                        <AlertTriangle size={40} />
                    </div>
                    <h1 className="text-2xl font-bold mb-2">Something went wrong</h1>
                    <p className="text-slate-400 mb-8 max-w-md mx-auto">
                        The application encountered an unexpected error.
                    </p>

                    <div className="bg-slate-900 rounded-xl p-4 mb-8 text-left w-full max-w-lg overflow-auto max-h-40 border border-white/5 font-mono text-xs text-red-300">
                        {this.state.error && this.state.error.toString()}
                    </div>

                    <button
                        onClick={this.handleReload}
                        className="btn-primary flex items-center gap-2"
                    >
                        <RefreshCcw size={18} />
                        <span>Reload Application</span>
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
