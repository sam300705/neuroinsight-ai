import { ArrowUpRight } from "lucide-react";
import { useLocation } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

export default function WorkspaceCommands({
  onClose,
}: {
  onClose: () => void;
}) {
  const { language, t } = useLanguage();
  const [, navigate] = useLocation();
  const hindi = language === "hi";
  const title = hindi ? "कार्यक्षेत्र में जाएँ" : "Go to…";
  const routes = [
    ["/", "home"],
    ["/analyse", "analyze"],
    ["/results", "results"],
    ["/history", "history"],
    ["/methodology", "methodology"],
    ["/performance", "performance"],
    ["/limitations", "limitations"],
    ["/responsible-use", "responsible"],
    ["/about", "about"],
  ] as const;

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="overflow-hidden rounded-2xl p-0"
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">
          {hindi
            ? "खोलने के लिए एक पृष्ठ चुनें।"
            : "Choose a workspace page to open."}
        </DialogDescription>
        <Command>
          <CommandInput autoFocus placeholder={title} aria-label={title} />
          <CommandList>
            <CommandEmpty>
              {hindi ? "कोई पृष्ठ नहीं मिला।" : "No matching page."}
            </CommandEmpty>
            {routes.map(([path, key]) => (
              <CommandItem
                key={path}
                value={t(key)}
                onSelect={() => {
                  navigate(path);
                  onClose();
                }}
              >
                {t(key)}
                <ArrowUpRight className="ml-auto size-4" aria-hidden="true" />
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
