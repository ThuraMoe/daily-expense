import { useEffect, useRef, useState } from "react";
import { getDatabase, onValue, push, ref, remove, set, update } from "firebase/database";
import type { User } from "firebase/auth";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { usePanels, type ExpenseRecord } from "@/context/PanelContext";
import { app } from "@/firebaseConfig";
import CategoryIcon from "@/components/CategoryIcon";
import DatePicker from "@/components/DatePicker";
import {
  CATEGORY_CONFIG,
  CATEGORY_SHORTCUTS,
  getCategoryMeta,
  getShortcutLetter,
} from "@/utils/CategoryConfig";
import {
  currencyCode,
  formatMoney,
  formatTotals,
  getLastCurrency,
  saveLastCurrency,
  sumByCurrency,
} from "@/utils/money";
import { formatDay, shiftDay, todayKey } from "@/utils/period";
import Tip from "@/components/Tip";
import CurrencySwitch from "@/components/CurrencySwitch";
import { useSwipe } from "@/hooks/useSwipe";
import { FreeFlakes, PanelScene, SnowCap } from "@/components/theme/Christmas";

const CATEGORIES = Object.keys(CATEGORY_CONFIG);

interface AddExpensePanelProps {
  /** "add" opens an empty form; "edit" fills it in with `expense`. */
  mode: "add" | "edit";
  /** Date to start on when adding (YYYY-MM-DD); defaults to today. */
  initialDate?: string;
  /** The expense being edited (edit mode only). */
  expense?: ExpenseRecord;
}

/**
 * AddExpensePanel
 *
 * The one add/edit expense panel. Phone: full-screen sheet. Web: panel on the
 * right with the page still visible. Has a date row (‹ date ›, swipe it on phone)
 * with a date picker (any date change puts the cursor back in Amount), a large amount box with a switch of the user's currencies
 * (just the sign when there is one; remembers the last currency; typing two digits after the point moves the cursor to Name), an optional name (empty = category name), a hidden "+ Note",
 * the category chips (phone: two scrolling rows with a count, an edge fade and ‹ › buttons; PC: Ctrl+letter shortcuts), and "Add to <date>" (Enter).
 * Below the form it lists every expense already on the chosen date (live, and it
 * follows the date arrows and picker); ones added in this panel are marked "Just
 * added" and have × to delete them at once (older ones are deleted in History).
 * After each add the panel stays open. Done opens that date in History when it
 * has expenses; × / Escape do so only after something was added.
 * Edit mode keeps the record's "active" value; a date change moves the record.
 *
 * Firebase path: /expenses/users/{uid}/daily-expenses/{YYYY-MM-DD}/{expenseId}
 *
 * @param {AddExpensePanelProps} props
 */
const AddExpensePanel = ({ mode, initialDate, expense }: AddExpensePanelProps) => {
  const { currentUser } = useAuth() as unknown as { currentUser: User | null };
  const { closePanel, markNewExpense, unmarkNewExpense, newExpenseIds } = usePanels();
  const navigate = useNavigate();
  const isEdit = mode === "edit" && !!expense;

  const [date, setDate] = useState(isEdit ? expense.date : initialDate ?? todayKey());
  const [amount, setAmount] = useState(isEdit ? String(expense.amount) : "");
  const [currency, setCurrency] = useState(isEdit ? currencyCode(expense.currency) : getLastCurrency());
  const [name, setName] = useState(isEdit && expense.name !== expense.category ? expense.name : "");
  const [note, setNote] = useState(isEdit ? expense.note ?? "" : "");
  const [showNote, setShowNote] = useState(isEdit && !!expense.note);
  const [category, setCategory] = useState(isEdit ? expense.category : CATEGORIES[0]);
  // Phone category strip: which ends are reached (no fade or arrow there).
  const chipsRef = useRef<HTMLDivElement>(null);
  const [chipEdges, setChipEdges] = useState({ start: true, end: false });
  const updateChipEdges = () => {
    const el = chipsRef.current;
    if (!el) return;
    const next = { start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 };
    setChipEdges((prev) => (prev.start === next.start && prev.end === next.end ? prev : next));
  };
  useEffect(() => {
    updateChipEdges();
    window.addEventListener("resize", updateChipEdges);
    return () => window.removeEventListener("resize", updateChipEdges);
  }, []);
  /** Scrolls the phone category strip most of a screen left (-1) or right (1). */
  const scrollChips = (dir: -1 | 1) => {
    const el = chipsRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.75 });
  };
  const [saving, setSaving] = useState(false);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Expenses added while this panel has been open, newest first.
  const [added, setAdded] = useState<ExpenseRecord[]>([]);
  // Every expense already saved on the chosen date (live; add mode only).
  const [dayItems, setDayItems] = useState<ExpenseRecord[]>([]);

  const amountRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  // Phone: swipe the date row left (next day) or right (day before), like its arrows.
  // A function update, so two quick swipes move two days.
  const swipe = useSwipe((dir) => setDate((d) => shiftDay(d, dir)));
  const panelRef = useRef<HTMLDivElement>(null);

  // Focus the amount box on open; lock page scroll behind the phone sheet.
  useEffect(() => {
    requestAnimationFrame(() => amountRef.current?.focus());
    const prev = document.body.style.overflow;
    if (window.matchMedia("(max-width: 767px)").matches) document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // After the date changes (arrows, swipe or picker), put the cursor back in Amount.
  const firstDate = useRef(true);
  useEffect(() => {
    if (firstDate.current) {
      firstDate.current = false;
      return;
    }
    requestAnimationFrame(() => amountRef.current?.focus());
  }, [date]);

  // Live list of the chosen date's expenses, so the panel shows what is already
  // there (and follows the date arrows and the date picker).
  useEffect(() => {
    setDayItems([]);
    if (isEdit || !currentUser) return;
    return onValue(
      ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses/${date}`),
      (snap) => {
        const items: ExpenseRecord[] = [];
        snap.forEach((child) => {
          items.push({ ...(child.val() as Omit<ExpenseRecord, "id">), id: child.key as string, date });
        });
        setDayItems(items);
      },
      (err) => console.error("Failed to load the day's expenses:", err)
    );
  }, [isEdit, currentUser, date]);

  // Closes the panel; after adding, shows that date's full list in History.
  const handleClose = () => {
    closePanel();
    if (!isEdit && added.length > 0) navigate(`/history?mode=day&date=${date}`);
  };

  // Ctrl+letter picks a category; Escape closes (while the date picker is closed).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pickerOpen) return;
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
        return;
      }
      if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) {
        const cat = CATEGORY_SHORTCUTS[e.key.toLowerCase()];
        if (cat) {
          e.preventDefault();
          setCategory(cat);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /**
   * handleSave
   *
   * Validates the amount, then adds a new expense (form clears but keeps date,
   * currency and category; the row appears in "Added to <date>") or saves the
   * edit (keeps "active"; moves the record when the date changed) and closes.
   */
  const handleSave = async () => {
    const value = Number(amount.replace(/,/g, ""));
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      setAmountError("Enter an amount greater than zero.");
      amountRef.current?.focus();
      return;
    }
    if (!currentUser) {
      setError("You must be signed in to add an expense.");
      return;
    }
    setAmountError(null);
    setError(null);
    setSaving(true);

    const payload = {
      name: name.trim() || category,
      amount: value,
      currency,
      category,
      date,
      note: note.trim(),
      active: isEdit ? expense.active !== false : true,
    };

    try {
      const db = getDatabase(app);
      const base = `expenses/users/${currentUser.uid}/daily-expenses`;
      saveLastCurrency(currency);

      if (isEdit) {
        if (date !== expense.date) {
          // Date changed: remove from the old day, create in the new day.
          await remove(ref(db, `${base}/${expense.date}/${expense.id}`));
          const newRef = push(ref(db, `${base}/${date}`));
          await set(newRef, payload);
          if (newExpenseIds.has(expense.id) && newRef.key) {
            unmarkNewExpense(expense.id);
            markNewExpense(newRef.key);
          }
        } else {
          await update(ref(db, `${base}/${date}/${expense.id}`), payload);
        }
        closePanel();
        return;
      }

      const newRef = push(ref(db, `${base}/${date}`));
      await set(newRef, payload);
      const id = newRef.key ?? String(Date.now());
      markNewExpense(id);
      setAdded((prev) => [{ id, ...payload }, ...prev]);
      setAmount("");
      setName("");
      setNote("");
      setShowNote(false);
      requestAnimationFrame(() => amountRef.current?.focus());
    } catch (err) {
      console.error("Failed to save expense:", err);
      setError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  /**
   * handleRemoveAdded
   *
   * Deletes a just-added expense from Firebase (no confirmation: it was just added).
   *
   * @param {ExpenseRecord} item - The added expense to remove.
   */
  const handleRemoveAdded = async (item: ExpenseRecord) => {
    if (!currentUser) return;
    try {
      await remove(
        ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses/${item.date}/${item.id}`)
      );
      setAdded((prev) => prev.filter((a) => a.id !== item.id));
      unmarkNewExpense(item.id);
    } catch (err) {
      console.error("Failed to remove expense:", err);
      setError("Failed to remove. Please try again.");
    }
  };

  // Enter saves — from the inputs and the category/currency chips, but not
  // inside the note box or on other buttons (×, Done, date arrows).
  const onFormKeyDown = (e: React.KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const isOtherButton = target instanceof HTMLButtonElement && target.getAttribute("role") !== "radio";
    if (e.key === "Enter" && !e.shiftKey && !(target instanceof HTMLTextAreaElement) && !isOtherButton) {
      e.preventDefault();
      if (!saving) handleSave();
    }
  };

  // The chosen date's list, newest first: saved items plus any just added that the
  // live list has not caught up with yet.
  const addedIds = new Set(added.map((a) => a.id));
  const dayList = [...dayItems, ...added.filter((a) => a.date === date && !dayItems.some((d) => d.id === a.id))].sort(
    (a, b) => (a.id < b.id ? 1 : a.id > b.id ? -1 : 0)
  );
  const latestAddedId = added.find((a) => a.date === date)?.id;
  const shortDate = formatDay(date, "short");

  return (
    <>
      {/* Web: invisible click-catcher so the page stays visible but a click outside closes. */}
      <button
        type="button"
        aria-label="Close add expense"
        tabIndex={-1}
        onClick={handleClose}
        className="fixed inset-0 z-40 hidden cursor-default bg-transparent md:block"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? "Edit expense" : "Add expense"}
        onKeyDown={onFormKeyDown}
        data-xm-panel
        className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-card px-[18px] pb-[max(16px,env(safe-area-inset-bottom))] pt-4 text-foreground animate-in slide-in-from-bottom-8 duration-200 md:inset-y-6 md:left-auto md:right-6 md:w-[440px] md:rounded-[32px] md:p-[26px] md:shadow-panel md:slide-in-from-right-8 md:slide-in-from-bottom-0"
      >
        <PanelScene />
        <FreeFlakes count={30} seed={7} />
        <div className="flex flex-col gap-3 md:gap-3.5">
          {/* Title + close */}
          <div className="flex items-center justify-between">
            <h2 className="text-[26px] font-bold text-title">{isEdit ? "Edit expense" : "Add expense"}</h2>
            <button
              type="button"
              aria-label="Close"
              data-xm-solid
              data-frost
              onClick={handleClose}
              className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-foreground"
            >
              <X size={18} strokeWidth={2} />
            </button>
          </div>

          {/* Date row */}
          <div
            {...swipe.bind}
            className="flex h-[52px] touch-pan-y select-none items-center justify-between overflow-hidden rounded-[18px] bg-panel px-1 md:rounded-2xl"
          >
            <button
              type="button"
              aria-label="Day before"
              onClick={() => setDate((d) => shiftDay(d, -1))}
              className="flex h-11 w-11 items-center justify-center"
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              aria-label="Pick a date"
              onClick={() => setPickerOpen(true)}
              style={swipe.contentStyle}
              className="flex h-11 items-center gap-2 rounded-[14px] bg-card px-3.5 text-base font-bold"
            >
              <CalendarDays size={18} strokeWidth={1.8} />
              {formatDay(date, "full")}
            </button>
            <button
              type="button"
              aria-label="Day after"
              onClick={() => setDate((d) => shiftDay(d, 1))}
              className="flex h-11 w-11 items-center justify-center"
            >
              <ChevronRight size={22} />
            </button>
          </div>

          {/* Amount + currency */}
          <div>
            <div className="flex gap-2.5">
              <div
                onClick={() => amountRef.current?.focus()}
                className={`xm-host flex h-[76px] flex-1 items-center gap-2.5 rounded-[22px] border-2 px-3 md:h-16 md:rounded-[18px] ${
                  amountError ? "border-warn" : "border-blue"
                }`}
              >
                {/* Currency before the amount (phone and PC): Tab goes Amount → Name. */}
                <CurrencySwitch value={currency} onChange={setCurrency} />
                <input
                  ref={amountRef}
                  aria-label="Amount"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => {
                    const next = e.target.value.replace(/[^0-9.,]/g, "");
                    // Typing the second digit after the point moves on to Name.
                    const done = (v: string) => /\.\d{2}$/.test(v);
                    if (done(next) && !done(amount) && next.length > amount.length) {
                      requestAnimationFrame(() => nameRef.current?.focus());
                    }
                    setAmount(next);
                    setAmountError(null);
                  }}
                  className="w-0 min-w-0 flex-1 bg-transparent text-right text-[38px] font-bold tracking-[-1px] outline-none placeholder:text-dimmed md:text-[30px]"
                />
                <SnowCap seed={3} />
              </div>
            </div>
            {amountError && <p className="mt-1.5 text-sm font-medium text-warn">{amountError}</p>}
          </div>

          {/* Name */}
          <input
            ref={nameRef}
            aria-label="Name (optional)"
            placeholder="Name (optional)"
            value={name}
            onChange={(e) => {
              const v = e.target.value;
              setName(v.charAt(0).toUpperCase() + v.slice(1));
            }}
            className="h-[52px] w-full rounded-[18px] bg-panel px-4 text-base outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-blue md:h-12 md:rounded-2xl"
          />

          {/* Note (hidden behind "+ Note") */}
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
            <button
              type="button"
              onClick={() => setShowNote(true)}
              className="-mt-1 self-start px-1 text-[15px] font-semibold text-link"
            >
              + Note
            </button>
          )}

          {/* Category chips: phone = two scrolling rows (with a count, an edge fade and
              ‹ › buttons so it is clear there are more); web = wrapped with shortcut letters */}
          <span className="-mb-1 text-[13px] font-bold text-muted-foreground md:hidden">
            Category · {CATEGORIES.length}
          </span>
          <div className="relative -mx-[18px] md:mx-0">
          <div
            ref={chipsRef}
            onScroll={updateChipEdges}
            role="radiogroup"
            aria-label="Category"
            className="scrollbar-none grid auto-cols-max grid-flow-col grid-rows-2 gap-2 overflow-x-auto scroll-smooth px-[18px] md:flex md:flex-wrap md:gap-1.5 md:px-0"
          >
            {CATEGORIES.map((cat) => {
              const selected = category === cat;
              const { color, Icon } = getCategoryMeta(cat);
              return (
                <Tip key={cat} label={`Ctrl + ${getShortcutLetter(cat)}`}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setCategory(cat)}
                    className={`flex h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full pl-2.5 pr-3.5 text-sm font-semibold transition-colors md:h-[34px] md:pl-2.5 md:pr-2 md:text-[13px] ${
                      selected ? "bg-selected text-selected-foreground" : "bg-panel text-foreground"
                    }`}
                  >
                    <Icon
                      size={18}
                      strokeWidth={1.8}
                      className="md:hidden"
                      style={{ color: selected ? "currentColor" : color }}
                    />
                    {cat}
                    <span
                      className={`hidden rounded-md px-[5px] py-0.5 text-[10px] font-bold md:inline ${
                        selected ? "bg-white/20 dark:bg-black/15" : "bg-[#e2e2e8] dark:bg-[#2a2a38]"
                      }`}
                    >
                      {selected ? `Ctrl ${getShortcutLetter(cat)}` : getShortcutLetter(cat)}
                    </span>
                  </button>
                </Tip>
              );
            })}
          </div>
            {/* Phone: fade and arrow at each edge that still has chips beyond it. */}
            {!chipEdges.start && (
              <div data-fade
                className="pointer-events-none absolute inset-y-0 left-0 flex w-14 items-center bg-gradient-to-r from-card from-30% to-transparent pl-1.5 md:hidden">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Previous categories"
                  onClick={() => scrollChips(-1)}
                  className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-card shadow-[0_2px_10px_rgba(11,11,18,0.18)]"
                >
                  <ChevronLeft size={20} />
                </button>
              </div>
            )}
            {!chipEdges.end && (
              <div data-fade
                className="pointer-events-none absolute inset-y-0 right-0 flex w-14 items-center justify-end bg-gradient-to-l from-card from-30% to-transparent pr-1.5 md:hidden">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="More categories"
                  onClick={() => scrollChips(1)}
                  className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-card shadow-[0_2px_10px_rgba(11,11,18,0.18)]"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-2xl bg-warn/10 px-3 py-2 text-sm font-medium text-warn">{error}</p>
          )}

          {/* Save */}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            data-glossy
            className="xm-host h-[58px] rounded-[20px] bg-blue text-lg font-bold text-white transition-opacity disabled:opacity-60 md:h-[54px] md:rounded-[18px] md:text-[17px]"
          >
            <SnowCap side="left" seed={13} />
            {saving
              ? "Saving…"
              : isEdit
              ? "Save changes"
              : (
                <>
                  Add to {shortDate}
                  <span className="hidden md:inline"> · Enter</span>
                </>
              )}
          </button>

          {/* Everything on the chosen date (just added ones first, with × to undo) */}
          {!isEdit && dayList.length > 0 && (
            <>
              <div className="mt-1.5 flex items-baseline justify-between gap-3">
                <span className="text-lg font-bold md:text-[15px]">On {shortDate}</span>
                <span className="truncate text-[15px] text-muted-foreground">
                  {dayList.length} {dayList.length === 1 ? "item" : "items"} · {formatTotals(sumByCurrency(dayList))}
                </span>
              </div>
              <ul className="xm-host flex flex-col gap-1.5" aria-live="polite" aria-label={`Expenses on ${shortDate}`}>
                <SnowCap seed={29} />
                {dayList.map((item) => {
                  const isLatest = item.id === latestAddedId;
                  const isAdded = addedIds.has(item.id);
                  const off = item.active === false;
                  return (
                    <li
                      key={item.id}
                      className={`flex h-14 items-center gap-3 rounded-[18px] px-2.5 ${isLatest ? "bg-highlight" : "bg-soft"} ${
                        off ? "opacity-45" : ""
                      }`}
                    >
                      <CategoryIcon category={item.category} size={38} />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-base font-bold">{item.name}</span>
                        <span className={`truncate text-xs font-semibold ${isLatest ? "text-link" : "text-muted-foreground"}`}>
                          {isLatest ? "Just added" : off ? `${item.category} · not counted` : item.category}
                        </span>
                      </div>
                      <span className="text-base font-bold">{formatMoney(Number(item.amount), currencyCode(item.currency))}</span>
                      {isAdded ? (
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => handleRemoveAdded(item)}
                          data-frost
                          className="flex h-9 w-9 flex-none items-center justify-center rounded-full border-[1.5px] border-[#c9cad6] text-muted-foreground dark:border-[#3a3a4a]"
                        >
                          <X size={14} strokeWidth={2.2} />
                        </button>
                      ) : (
                        // Same width as the × so amounts line up; saved items are deleted in History.
                        <span className="w-9 flex-none" aria-hidden="true" />
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        <div className="min-h-4 flex-1" />

        {/* Done */}
        {!isEdit && (
          <button
            type="button"
            onClick={() => {
              // With items on this date, Done opens that day in History.
              closePanel();
              if (dayList.length > 0) navigate(`/history?mode=day&date=${date}`);
            }}
            data-frost
            className="xm-host mt-3 h-14 flex-none rounded-[20px] border-[1.5px] border-foreground text-[17px] font-bold"
          >
            <SnowCap side="left" seed={19} />
            {dayList.length > 0 ? `Done · see all of ${shortDate}` : "Done"}
          </button>
        )}
      </div>

      <DatePicker
        open={pickerOpen}
        value={date}
        instant
        onClose={() => setPickerOpen(false)}
        onConfirm={(d) => {
          setDate(d);
          setPickerOpen(false);
          requestAnimationFrame(() => amountRef.current?.focus());
        }}
      />
    </>
  );
};

export default AddExpensePanel;
