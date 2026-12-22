import { usePanels } from "@/context/PanelContext";
import AddExpenseModal from "@/components/AddExpenseModal";
import AddIncomeModal from "@/components/AddIncomeModal";

/**
 * PanelHost
 *
 * Renders whichever add/edit panel is open (expense or income), once for the whole app.
 */
const PanelHost = () => {
  const { panel, closePanel } = usePanels();

  return (
    <>
      <AddExpenseModal
        open={panel.kind === "addExpense" || panel.kind === "editExpense"}
        onClose={closePanel}
        editExpense={
          panel.kind === "editExpense"
            ? { ...panel.expense, note: panel.expense.note ?? "", active: panel.expense.active !== false }
            : undefined
        }
        defaultDate={panel.kind === "addExpense" ? panel.date : undefined}
      />
      <AddIncomeModal
        open={panel.kind === "addIncome" || panel.kind === "editIncome"}
        onClose={closePanel}
        editIncome={panel.kind === "editIncome" ? panel.income : undefined}
      />
    </>
  );
};

export default PanelHost;
