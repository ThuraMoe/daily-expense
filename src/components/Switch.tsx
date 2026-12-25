/**
 * Switch
 *
 * A simple on/off switch (the theme's main color when on). Used on the Me page and the
 * Themes & Color page.
 *
 * @param {boolean} on - Whether it is on.
 * @param {(v: boolean) => void} onChange - Called with the new value when tapped.
 * @param {string} label - Accessible name.
 */
const Switch = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={() => onChange(!on)}
    className={`relative h-8 w-[52px] flex-none rounded-full transition-colors ${on ? "bg-blue" : "bg-[#c9cad6] dark:bg-[#3a3a4a]"}`}
  >
    <span
      className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-[24px]" : "left-1"}`}
    />
  </button>
);

export default Switch;
