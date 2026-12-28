import { useEffect, useRef, useState } from "react";
import { getDatabase, push, ref, remove, set, update } from "firebase/database";
import type { User } from "firebase/auth";
import { ArrowUp, CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { usePanels, type IncomeRecord } from "@/context/PanelContext";
import { app } from "@/firebaseConfig";
import DatePicker from "@/components/DatePicker";
import ConfirmDialog from "@/components/ConfirmDialog";
import CurrencySwitch from "@/components/CurrencySwitch";
import { currencyCode, formatMoney, formatTotals, getLastCurrency, saveLastCurrency, sumByCurrency } from "@/utils/money";
import { formatDay, shiftDay, todayKey } from "@/utils/period";
import { FreeFlakes, PanelScene, SnowCap } from "@/components/theme/Christmas";

/** Quick picks for the source field. */
const SOURCE_SUGGESTIONS = ["Salary", "Freelance", "Bonus", "Gift", "Other"];

interface AddIncomePanelProps {
  /** "add" opens an empty form; "edit" fills it in with `income`. */
  mode: "add" | "edit";
  /** The income record being edited (edit mode only). */
  income?: IncomeRecord;
}

/**
 * AddIncomePanel
 *
 * Add/edit income panel in the same pattern as the add expense panel: full-screen
 * sheet on phone, right-side panel on web. Date row (‹ date ›) with a date picker,
 * amount with a switch of the user's currencies (remembers the last one), source with quick
 * picks, a hidden "+ Note", and "Add income" (Enter). After each add the panel
 * stays open and lists what was added; × on a row deletes it. Edit mode can also
 * delete the record; a month change moves the record to the new month.
 *
 * Firebase path: /expenses/users/{uid}/income/{YYYY-MM}/{incomeId}
 *
 * @param {AddIncomePanelProps} props
 */
const AddIncomePanel = ({ mode, income }: AddIncomePanelProps) => {
  const { currentUser } = useAuth() as unknown as { currentUser: User | null };
  const { closePanel } = usePanels();
  const isEdit = mode === "edit" && !!income;

  const [date, setDate] = useState(isEdit ? income.date : todayKey());
  const [amount, setAmount] = useState(isEdit ? String(income.amount) : "");
  const [currency, setCurrency] = useState(isEdit ? currencyCode(income.currency) : getLastCurrency());
  const [source, setSource] = useState(isEdit ? income.source : "");
  const [note, setNote] = useState(isEdit ? income.note ?? "" : "");
  const [showNote, setShowNote] = useState(isEdit && !!income.note);
  const [saving, setSaving] = useState(false);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [added, setAdded] = useState<IncomeRecord[]>([]);
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    requestAnimationFrame(() => amountRef.current?.focus());
    const prev = document.body.style.overflow;
    if (window.matchMedia("(max-width: 767px)").matches) document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Escape closes (while no dialog is open on top).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pickerOpen && !confirmDelete) closePanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pickerOpen, confirmDelete, closePanel]);

  const base = currentUser ? `expenses/users/${currentUser.uid}/income` : "";

  /**
   * handleSave
   *
   * Validates the amount, then adds a new income record (form clears, keeps date
   * and currency) or saves the edit (moves the record if the month changed) and closes.
   */
  const handleSave = async () => {
    const value = Number(amount.replace(/,/g, ""));
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      setAmountError("Enter an amount greater than zero.");
      amountRef.current?.focus();
      return;
    }
    if (!currentUser) {
      setError("You must be signed in to add income.");
      return;
    }
    setAmountError(null);
    setError(null);
    setSaving(true);
    const payload = { amount: value, currency, source: source.trim(), date, note: note.trim() };
    const yearMonth = date.slice(0, 7);
    try {
      const db = getDatabase(app);
      saveLastCurrency(currency);
      if (isEdit) {
        if (yearMonth !== income.yearMonth) {
          await remove(ref(db, `${base}/${income.yearMonth}/${income.id}`));
          await set(push(ref(db, `${base}/${yearMonth}`)), payload);
        } else {
          await update(ref(db, `${base}/${yearMonth}/${income.id}`), payload);
        }
        closePanel();
        return;
      }
      const newRef = push(ref(db, `${base}/${yearMonth}`));
      await set(newRef, payload);
      setAdded((prev) => [{ id: newRef.key ?? String(Date.now()), yearMonth, ...payload }, ...prev]);
      setAmount("");
      setSource("");
      setNote("");
      setShowNote(false);
      requestAnimationFrame(() => amountRef.current?.focus());
    } catch (err) {
      console.error("Failed to save income:", err);
      setError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  /**
   * removeRecord
   *
   * Deletes an income record (a just-added one, or the one being edited).
   *
   * @param {IncomeRecord} rec - The record to delete.
   * @returns {Promise<boolean>} True when deleted.
   */
  const removeRecord = async (rec: IncomeRecord): Promise<boolean> => {
    if (!currentUser) return false;
    try {
      await remove(ref(getDatabase(app), `${base}/${rec.yearMonth}/${rec.id}`));
      return true;
    } catch (err) {
      console.error("Failed to delete income:", err);
      setError("Failed to delete. Please try again.");
      return false;
    }
  };

  const onFormKeyDown = (e: React.KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const isOtherButton = target instanceof HTMLButtonElement && target.getAttribute("role") !== "radio";
    if (e.key === "Enter" && !e.shiftKey && !(target instanceof HTMLTextAreaElement) && !isOtherButton) {
      e.preventDefault();
      if (!saving) handleSave();
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label="Close income panel"
        tabIndex={-1}
        onClick={closePanel}
        className="fixed inset-0 z-40 hidden cursor-default bg-transparent md:block"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? "Edit income" : "Add income"}
        onKeyDown={onFormKeyDown}
        data-xm-panel
        className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-card px-[18px] pb-[max(16px,env(safe-area-inset-bottom))] pt-4 text-foreground animate-in slide-in-from-bottom-8 duration-200 md:inset-y-6 md:left-auto md:right-6 md:w-[440px] md:rounded-[32px] md:p-[26px] md:shadow-panel md:slide-in-from-right-8 md:slide-in-from-bottom-0"
      >
        <PanelScene />
        <FreeFlakes count={30} seed={7} />
        <div className="flex flex-col gap-3 md:gap-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[26px] font-bold text-title">{isEdit ? "Edit income" : "Add income"}</h2>
            <button
              type="button"
              aria-label="Close"
              data-xm-solid
              data-frost
              onClick={closePanel}
              className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-foreground"
            >
              <X size={18} strokeWidth={2} />
            </button>
          </div>

          <div className="flex h-[52px] items-center justify-between rounded-[18px] bg-panel px-1 md:rounded-2xl">
            <button type="button" aria-label="Day before" onClick={() => setDate(shiftDay(date, -1))} className="flex h-11 w-11 items-center justify-center">
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              aria-label="Pick a date"
              onClick={() => setPickerOpen(true)}
              className="flex h-11 items-center gap-2 rounded-[14px] bg-card px-3.5 text-base font-bold"
            >
              <CalendarDays size={18} strokeWidth={1.8} />
              {formatDay(date, "full")}
            </button>
            <button type="button" aria-label="Day after" onClick={() => setDate(shiftDay(date, 1))} className="flex h-11 w-11 items-center justify-center">
              <ChevronRight size={22} />
            </button>
          </div>

          <div>
            <div
              onClick={() => amountRef.current?.focus()}
              data-income-amount
              className={`xm-host flex h-[76px] items-center gap-2.5 rounded-[22px] border-2 px-3 md:h-16 md:rounded-[18px] ${
                amountError ? "border-warn" : "border-good"
              }`}
            >
              <CurrencySwitch value={currency} onChange={setCurrency} />
              <input
                ref={amountRef}
                aria-label="Amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value.replace(/[^0-9.,]/g, ""));
                  setAmountError(null);
                }}
                className="w-0 min-w-0 flex-1 bg-transparent text-right text-[36px] font-bold tracking-[-1px] outline-none placeholder:text-dimmed md:text-[30px]"
              />
              <SnowCap seed={3} />
            </div>
            {amountError && <p className="mt-1.5 text-sm font-medium text-warn">{amountError}</p>}
          </div>

          <input
            aria-label="Source"
            placeholder="Source (e.g. Salary)"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="h-[52px] w-full rounded-[18px] bg-panel px-4 text-base outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-blue md:h-12 md:rounded-2xl"
          />
          <div role="radiogroup" aria-label="Source suggestions" className="flex flex-wrap gap-1.5">
            {SOURCE_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={source === s}
                onClick={() => setSource(s)}
                className={`h-9 rounded-full px-3.5 text-sm font-semibold ${
                  source === s ? "bg-selected text-selected-foreground" : "bg-panel text-foreground"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {showNote ? (
            <textarea
              aria-label="Note"
              placeholder="Note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="w-full resize-none rounded-[18px] bg-panel px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-blue md:rounded-2xl"
            />
          ) : (
            <button type="button" onClick={() => setShowNote(true)} className="self-start px-1 text-[15px] font-semibold text-link">
              + Note
            </button>
          )}

          {error && <p className="rounded-2xl bg-warn/10 px-3 py-2 text-sm font-medium text-warn">{error}</p>}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            data-glossy
            className="xm-host h-[58px] rounded-[20px] bg-selected text-lg font-bold text-selected-foreground disabled:opacity-60 md:h-[54px] md:rounded-[18px] md:text-[17px]"
          >
            <SnowCap side="left" seed={13} />
            {saving ? "Saving…" : isEdit ? "Save changes" : (
              <>
                Add income<span className="hidden md:inline"> · Enter</span>
              </>
            )}
          </button>

          {isEdit && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              data-frost
              className="h-12 rounded-[18px] text-base font-semibold text-warn"
            >
              Delete this income
            </button>
          )}

          {!isEdit && added.length > 0 && (
            <>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-lg font-bold md:text-[15px]">Added</span>
                <span className="text-[15px] text-muted-foreground">
                  {added.length} {added.length === 1 ? "entry" : "entries"} · {formatTotals(sumByCurrency(added))}
                </span>
              </div>
              <ul className="xm-host flex flex-col gap-1.5" aria-live="polite">
                <SnowCap seed={29} />
                {added.map((item, i) => (
                  <li key={item.id} className={`flex h-14 items-center gap-3 rounded-[18px] px-2.5 ${i === 0 ? "bg-highlight" : "bg-soft"}`}>
                    <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-xl bg-good/15 text-good">
                      <ArrowUp size={18} strokeWidth={1.8} />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-base font-bold">{item.source || "Income"}</span>
                      <span className={`text-xs font-semibold ${i === 0 ? "text-link" : "text-muted-foreground"}`}>
                        {i === 0 ? "Just added" : formatDay(item.date, "short")}
                      </span>
                    </div>
                    <span className="text-base font-bold text-good">{formatMoney(item.amount, item.currency)}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${item.source || "income"}`}
                      onClick={async () => {
                        if (await removeRecord(item)) setAdded((prev) => prev.filter((a) => a.id !== item.id));
                      }}
                      data-frost
                      className="flex h-9 w-9 flex-none items-center justify-center rounded-full border-[1.5px] border-[#c9cad6] text-muted-foreground dark:border-[#3a3a4a]"
                    >
                      <X size={14} strokeWidth={2.2} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="min-h-4 flex-1" />
        {!isEdit && (
          <button
            type="button"
            onClick={closePanel}
            data-frost
            className="xm-host mt-3 h-14 flex-none rounded-[20px] border-[1.5px] border-foreground text-[17px] font-bold"
          >
            <SnowCap side="left" seed={19} />
            Done
          </button>
        )}
      </div>

      <DatePicker
        open={pickerOpen}
        value={date}
        showMarks={false}
        onClose={() => setPickerOpen(false)}
        onConfirm={(d) => {
          setDate(d);
          setPickerOpen(false);
        }}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Delete income?"
        message={
          isEdit && (
            <>
              <strong className="text-foreground">{income.source || "Income"}</strong> ·{" "}
              {formatMoney(income.amount, income.currency)} on {formatDay(income.date, "medium")}. This cannot be undone.
            </>
          )
        }
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          if (isEdit && (await removeRecord(income))) {
            setConfirmDelete(false);
            closePanel();
          }
        }}
      />
    </>
  );
};

export default AddIncomePanel;
