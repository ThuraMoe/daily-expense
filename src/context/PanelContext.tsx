import { createContext, useCallback, useContext, useMemo, useState } from "react";

/** An expense record as stored, plus its id and date bucket. */
export interface ExpenseRecord {
  id: string;
  date: string;
  name: string;
  amount: number;
  currency: string;
  category: string;
  note?: string;
  active?: boolean;
}

/** An income record as stored, plus its id and month bucket. */
export interface IncomeRecord {
  id: string;
  yearMonth: string;
  amount: number;
  currency: string;
  source: string;
  date: string;
  note: string;
}

/** Which panel is open, and with what. */
export type PanelState =
  | { kind: "none" }
  | { kind: "addExpense"; date?: string }
  | { kind: "editExpense"; expense: ExpenseRecord }
  | { kind: "addIncome" }
  | { kind: "editIncome"; income: IncomeRecord };

interface PanelContextValue {
  panel: PanelState;
  /** Opens the add expense panel, optionally on a given date (YYYY-MM-DD). */
  openAddExpense: (date?: string) => void;
  /** Opens the same panel filled in with an expense to edit. */
  openEditExpense: (expense: ExpenseRecord) => void;
  /** Opens the add income panel. */
  openAddIncome: () => void;
  /** Opens the income panel filled in with an income record to edit. */
  openEditIncome: (income: IncomeRecord) => void;
  /** Closes whichever panel is open. */
  closePanel: () => void;
  /** Ids of expenses added since the app was opened; History marks them "New". */
  newExpenseIds: Set<string>;
  /** Remembers an expense id as added in this session. */
  markNewExpense: (id: string) => void;
  /** Forgets an expense id (for example after it was removed). */
  unmarkNewExpense: (id: string) => void;
}

const PanelContext = createContext<PanelContextValue | null>(null);

/**
 * PanelProvider
 *
 * Holds which add/edit panel is open (expense or income) so any page or button
 * can open it, and remembers which expenses were added in this session so
 * History can label them "New".
 *
 * @param {React.ReactNode} children - The app shell.
 */
export const PanelProvider = ({ children }: { children: React.ReactNode }) => {
  const [panel, setPanel] = useState<PanelState>({ kind: "none" });
  const [newExpenseIds, setNewExpenseIds] = useState<Set<string>>(() => new Set());

  const openAddExpense = useCallback((date?: string) => setPanel({ kind: "addExpense", date }), []);
  const openEditExpense = useCallback(
    (expense: ExpenseRecord) => setPanel({ kind: "editExpense", expense }),
    []
  );
  const openAddIncome = useCallback(() => setPanel({ kind: "addIncome" }), []);
  const openEditIncome = useCallback(
    (income: IncomeRecord) => setPanel({ kind: "editIncome", income }),
    []
  );
  const closePanel = useCallback(() => setPanel({ kind: "none" }), []);

  const markNewExpense = useCallback((id: string) => {
    setNewExpenseIds((prev) => new Set(prev).add(id));
  }, []);
  const unmarkNewExpense = useCallback((id: string) => {
    setNewExpenseIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      panel,
      openAddExpense,
      openEditExpense,
      openAddIncome,
      openEditIncome,
      closePanel,
      newExpenseIds,
      markNewExpense,
      unmarkNewExpense,
    }),
    [
      panel,
      openAddExpense,
      openEditExpense,
      openAddIncome,
      openEditIncome,
      closePanel,
      newExpenseIds,
      markNewExpense,
      unmarkNewExpense,
    ]
  );

  return <PanelContext.Provider value={value}>{children}</PanelContext.Provider>;
};

/**
 * usePanels
 *
 * Reads the panel context (open/close the add panels, "New" expense ids).
 *
 * @returns {PanelContextValue} Panel state and actions.
 */
export const usePanels = () => {
  const ctx = useContext(PanelContext);
  if (!ctx) throw new Error("usePanels must be used within PanelProvider");
  return ctx;
};
