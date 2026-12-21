import { Field, Select } from "@/shared/ui";
import type { SlotErrors, SlotValues } from "../model/slot";

export type Resources = { instructors: { id: string; name: string }[]; vehicles: { id: string; registration: string }[] };

export function SlotFields({ values, errors, resources, onChange }: { values: SlotValues; errors: SlotErrors; resources: Resources; onChange: (values: SlotValues) => void }) {
  const bind = (key: keyof SlotValues) => ({ value: values[key], error: errors[key], onChange: (event: { target: { value: string } }) => onChange({ ...values, [key]: event.target.value }) });
  return (
    <>
      <Select label="Moniteur" placeholder="Choisir…" options={resources.instructors.map(item => ({ value: item.id, label: item.name }))} {...bind("instructorId")} />
      <Select label="Véhicule" placeholder="Choisir…" options={resources.vehicles.map(item => ({ value: item.id, label: item.registration }))} {...bind("vehicleId")} />
      <Field label="Date" type="date" required {...bind("date")} />
      <Field label="Heure de début (Douala)" type="time" required {...bind("time")} />
      <Field label="Durée (minutes)" inputMode="numeric" required {...bind("duration")} />
    </>
  );
}
