import { ReactNode } from "react";
import QueryStateHandler, { QueryStateHandlerProps } from "@/components/QueryStateHandler";

/**
 * FinancialQueryHandler – thin wrapper around the generic QueryStateHandler.
 * It allows the Financial module to use a more domain‑specific name without
 * duplicating logic. All props are passed through unchanged.
 */
export default function FinancialQueryHandler(props: QueryStateHandlerProps) {
  return <QueryStateHandler {...props} />;
}
