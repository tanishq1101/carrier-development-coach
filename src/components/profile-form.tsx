"use client";

import { saveProfile } from "@/app/dashboard/actions";
import { Button, Field, inputStyle } from "@/components/ui/primitives";
import { useAct } from "@/components/ui/toast";
import { COUNTRIES } from "@/lib/countries";
import { ROLES } from "@/server/engines/taxonomy";

type Values = { targetRole: string | null; level: string; country: string | null; remoteOnly: boolean; hoursPerWeek: number };

export function RoleInput({ id = "targetRole", name = "targetRole", value, required }: { id?: string; name?: string; value?: string | null; required?: boolean }) {
  return (
    <>
      <input id={id} name={name} list={`${id}-roles`} defaultValue={value ?? ""} required={required} maxLength={80} autoComplete="off" placeholder="Such as Data Analyst" className={inputStyle} />
      <datalist id={`${id}-roles`}>
        {ROLES.map((r) => (
          <option key={r.name} value={r.name} />
        ))}
      </datalist>
    </>
  );
}

export function ProfileForm({ values, submit = "Save", done = "Saved" }: { values: Values; submit?: string; done?: string }) {
  const { act, pending } = useAct();
  return (
    <form action={(data) => act(() => saveProfile(data), { done })} className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label="The role you want" htmlFor="targetRole" hint="Pick from the list for the most detailed comparison. Other titles work with fewer checks.">
          <RoleInput value={values.targetRole} required />
        </Field>
      </div>
      <Field label="Your level" htmlFor="level">
        <select id="level" name="level" defaultValue={values.level} className={inputStyle}>
          <option value="entry">Student or first job</option>
          <option value="mid">2 to 5 years</option>
          <option value="senior">5 years or more</option>
          <option value="lead">Leading people</option>
        </select>
      </Field>
      <Field label="Hours a week for this" htmlFor="hoursPerWeek" hint="Used to turn your plan into weeks.">
        <input id="hoursPerWeek" name="hoursPerWeek" type="number" inputMode="numeric" min={1} max={60} required defaultValue={values.hoursPerWeek} className={inputStyle} />
      </Field>
      <Field label="Country" htmlFor="country" hint="Leave empty to see jobs from anywhere.">
        <input id="country" name="country" list="countries" defaultValue={values.country ?? ""} autoComplete="country-name" maxLength={60} className={inputStyle} />
        <datalist id="countries">
          {COUNTRIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </Field>
      <label className="flex min-h-11 items-center gap-3 self-start text-sm font-semibold sm:mt-7">
        <input type="checkbox" name="remoteOnly" defaultChecked={values.remoteOnly} className="size-5 accent-dado" />
        Remote jobs only
      </label>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving" : submit}
        </Button>
      </div>
    </form>
  );
}
