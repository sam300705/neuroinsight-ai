import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home } from "lucide-react";
import { useLocation } from "wouter";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";

export default function NotFound() {
  const [, setLocation] = useLocation();
  const { language } = useLanguage();
  const text = copyFor(language).notFound;

  const handleGoHome = () => {
    setLocation("/");
  };

  return (
    <div className="min-h-[50vh] w-full grid place-items-center">
      <Card className="workspace-panel w-full max-w-lg">
        <CardContent className="pt-8 pb-8 text-center">
          <div className="flex justify-center mb-6">
            <AlertCircle className="size-9 text-muted-foreground" aria-hidden="true" />
          </div>

          <h1 className="text-4xl font-bold text-foreground mb-2">404</h1>

          <h2 className="text-xl font-semibold text-foreground mb-4">
            {text.title}
          </h2>

          <p className="text-muted-foreground mb-8 leading-relaxed">
            {text.detail}
          </p>

          <div
            id="not-found-button-group"
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <Button
              onClick={handleGoHome}
              className="workspace-action workspace-action-primary"
            >
              <Home className="w-4 h-4 mr-2" />
              {text.home}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
