import { usePanels } from "@/context/PanelContext";
import AddExpensePanel from "@/components/AddExpensePanel";
import AddIncomeModal from "@/components/AddIncomeModal";

/**
 * PanelHost
 *
 * Renders whichever add/edit panel is open (expense or income), once for the whole app.
 * The expense panel is re-mounted each time it opens, so it always starts fresh.
 */
const PanelHost = () => {
  const { panel, closePanel } = usePanels();

  return (
    <>
      {panel.kind === "addExpense" && <AddExpensePanel key="add" mode="add" initialDate={panel.date} />}
      {panel.kind === "editExpense" && (
        <AddExpensePanel key={`edit-${panel.expense.id}`} mode="edit" expense={panel.expense} />
      )}
      <AddIncomeModal
        open={panel.kind === "addIncome" || panel.kind === "editIncome"}
        onClose={closePanel}
        editIncome={panel.kind === "editIncome" ? panel.income : undefined}
      />
    </>
  );
};

export default PanelHost;
