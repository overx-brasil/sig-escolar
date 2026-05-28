import * as React from "react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Info } from "lucide-react";
import { QUIP_NETWORK_DISCLAIMER } from "@/experimental/quip";

interface QuipDisclaimerProps {
  className?: string;
}

export const QuipDisclaimer = ({ className }: QuipDisclaimerProps) => {
  return (
    <Alert variant="default" className={className}>
      <Info className="h-4 w-4 flex-shrink-0" />
      <AlertTitle>{QUIP_NETWORK_DISCLAIMER.title}</AlertTitle>
      <AlertDescription>{QUIP_NETWORK_DISCLAIMER.message}</AlertDescription>
    </Alert>
  );
};