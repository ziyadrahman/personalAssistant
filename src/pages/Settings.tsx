import { RotateCcwIcon } from 'lucide-react';
import { useStore } from '../store/store';
import { Button, Card, Field, inputClass, Kbd, PageHeader, Select } from '../components/ui';
import { fmtClock, parseClock, toInputClock } from '../lib/time';
import { WebPushTestCard } from '../components/WebPushTestCard';

export function Settings() {
  const { settings, dispatch } = useStore();
  const patch = (p: Partial<typeof settings>) => dispatch({ type: 'UPDATE_SETTINGS', patch: p });

  return (
    <div className="mx-auto max-w-[760px] px-4 py-5 md:px-10 md:py-9">
      <PageHeader title="Settings" subtitle="A handful of switches. Nothing else to configure." />

      <WebPushTestCard />

      <Card className="mb-4 p-4 sm:p-6">
        <h2 className="mb-4 sm:mb-5 text-[13px] font-medium text-ink">Day</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <Field label="Your name">
            <input
              value={settings.userName}
              onChange={(e) => patch({ userName: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Day start time">
            <input
              type="time"
              value={toInputClock(settings.dayStartMin)}
              onChange={(e) => patch({ dayStartMin: parseClock(e.target.value) })}
              className={inputClass}
            />
          </Field>
          <Field
            label="Available hours"
            hint={`Ends at ${fmtClock(settings.dayStartMin + settings.availableHours * 60)} · Used for capacity limit`}
          >
            <Select
              value={settings.availableHours}
              onChange={(e) => patch({ availableHours: Number(e.target.value) })}>
              {[4, 5, 6, 7, 8, 9, 10, 12].map((h) => (
                <option key={h} value={h}>
                  {h} Hours
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Field label="Break every">
              <Select
                value={settings.breakEveryMin}
                onChange={(e) => patch({ breakEveryMin: Number(e.target.value) })}>
                {[60, 90, 120, 180, 9999].map((m) => (
                  <option key={m} value={m}>
                    {m === 9999 ? 'Never' : `${m / 60} h`}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Break length">
              <Select
                value={settings.breakLengthMin}
                onChange={(e) => patch({ breakLengthMin: Number(e.target.value) })}>
                {[0, 10, 15, 20, 25, 30].map((m) => (
                  <option key={m} value={m}>
                    {m === 0 ? 'None' : `${m} min`}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </div>
      </Card>

      <Card className="mb-4 divide-y divide-line p-0">
        <h2 className="px-5 sm:px-6 pb-3 sm:pb-4 pt-5 sm:pt-6 text-[13px] font-medium text-ink">Execution</h2>
        <Toggle
          label="Auto-start the next task"
          description="When you finish a task, the next one in the plan starts immediately."
          checked={settings.autoStartNext}
          onChange={(v) => patch({ autoStartNext: v })}
        />
        <Toggle
          label="Sound on finish"
          description="A short chime when a task is completed."
          checked={settings.soundOnFinish}
          onChange={(v) => patch({ soundOnFinish: v })}
        />
      </Card>

      <Card className="mb-4 p-4 sm:p-6">
        <h2 className="mb-4 text-[13px] font-medium text-ink">Keyboard</h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-[13px]">
          {[
            ['Command palette', ['⌘', 'K']],
            ['Go to Dashboard', ['G', 'D']],
            ['Go to Brain Dump', ['G', 'B']],
            ["Go to Today's Plan", ['G', 'T']],
            ['Go to Work Mode', ['G', 'W']],
            ['Go to History', ['G', 'H']],
            ['Pause / resume timer', ['space']],
            ['Finish current task', ['F']],
            ['Skip current task', ['S']],
            ['Exit Work Mode', ['esc']]].
            map(([label, keys]) =>
              <li key={label as string} className="flex items-center justify-between gap-4">
                <span className="text-ink-soft">{label as string}</span>
                <span className="flex gap-1">
                  {(keys as string[]).map((k) =>
                    <Kbd key={k}>{k}</Kbd>
                  )}
                </span>
              </li>
            )}
        </ul>
      </Card>

      <Card className="flex items-center justify-between p-6">
        <div>
          <h2 className="text-[13px] font-medium text-ink">Reset today</h2>
          <p className="mt-1 text-[12px] text-ink-muted">
            Clears timers and today's progress. History and Brain Dump stay untouched.
          </p>
        </div>
        <Button onClick={() => dispatch({ type: 'RESET_DAY' })}>
          <RotateCcwIcon size={13} /> Reset day
        </Button>
      </Card>
    </div>);

}

function Toggle({
  label,
  description,
  checked,
  onChange





}: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void; }) {
  return (
    <div className="flex items-center justify-between gap-6 px-6 py-4">
      <div>
        <p className="text-[13px] text-ink">{label}</p>
        <p className="mt-0.5 text-[12px] text-ink-muted">{description}</p>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${checked ? 'bg-ink' : 'bg-black/[0.12]'}`
        }>

        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`
          } />

      </button>
    </div>);

}