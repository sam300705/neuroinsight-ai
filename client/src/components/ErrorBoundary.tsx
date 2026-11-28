import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="grid min-h-screen place-items-center bg-background p-4 sm:p-8">
          <section className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <AlertTriangle
              aria-hidden="true"
              className="mb-4 size-6 text-destructive"
            />

            <h1 className="mb-3 text-2xl font-semibold">
              This page could not be loaded.
            </h1>
            <p
              className="mb-6 text-sm leading-6 text-muted-foreground"
              role="alert"
            >
              Check your connection and reload the page. Reloading clears any
              unsaved analysis; only reload when you are ready to select the
              research image again.
            </p>

            <Button type="button" onClick={() => window.location.reload()}>
              <RotateCcw aria-hidden="true" />
              Reload Page
            </Button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
