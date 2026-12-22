import { usePanels } from "@/context/PanelContext";
import AddExpensePanel from "@/components/AddExpensePanel";
import AddIncomePanel from "@/components/AddIncomePanel";

/**
 * PanelHost
 *
 * Renders whichever add/edit panel is open (expense or income), once for the whole app.
 * Each panel is re-mounted when it opens, so it always starts fresh.
 */
const PanelHost = () => {
  const { panel } = usePanels();

  return (
    <>
      {panel.kind === "addExpense" && <AddExpensePanel key="add" mode="add" initialDate={panel.date} />}
      {panel.kind === "editExpense" && (
        <AddExpensePanel key={`edit-${panel.expense.id}`} mode="edit" expense={panel.expense} />
      )}
      {panel.kind === "addIncome" && <AddIncomePanel key="add-income" mode="add" />}
      {panel.kind === "editIncome" && (
        <AddIncomePanel key={`edit-${panel.income.id}`} mode="edit" income={panel.income} />
      )}
    </>
  );
};

export default PanelHost;
