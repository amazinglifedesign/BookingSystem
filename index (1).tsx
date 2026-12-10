import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { getAvailability, createBooking } from "@/lib/booking.functions";
import { useI18n, useTimeZone, fmtFull } from "@/lib/i18n";
import { SlotPicker } from "@/components/SlotPicker";
import { BrandHeader } from "@/components/BrandHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Sparkles } from "lucide-react";

type BookingInput = { slotStart: string; name: string; email: string; phone: string; note: string; language: string; consent: true; callType: "audio" | "video"; platform: "whatsapp" | "google_meet" };

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Book a Life Design Call — Amazing Holistic Therapies" }] }),
  component: Index,
});

function Index() {
  const { t, lang } = useI18n();
  const tz = useTimeZone();
  const qc = useQueryClient();
  const fetchSlots = useServerFn(getAvailability);
  const book = useServerFn(createBooking);
  const slots = useQuery({ queryKey: ["availability"], queryFn: () => fetchSlots() });
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", note: "", callType: "video", platform: "google_meet" });
  const [consent, setConsent] = useState(false);
  const [done, setDone] = useState<{ token: string; slot: string } | null>(null);

  const m = useMutation({
    mutationFn: (data: BookingInput) => book({ data }),
    onSuccess: (r, vars) => {
      if (r.ok) setDone({ token: r.token, slot: vars.slotStart });
      else { toast.error(r.error === "taken" ? t.errTaken : t.errUnavailable); setSelected(null); }
      qc.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: () => toast.error(t.errGeneric),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) { toast.error(t.pickSlot); return; }
    m.mutate({ ...form, slotStart: selected, language: lang, consent: true,
      callType: form.callType as "audio" | "video", platform: form.platform as "whatsapp" | "google_meet" });
  };

  const link = done && typeof window !== "undefined" ? `${window.location.origin}/reschedule/${done.token}` : "";

  return (
    <main className="flower-bg min-h-screen px-4 pb-16">
      <BrandHeader tagline={t.tagline} />
      <section className="mx-auto mt-8 max-w-4xl rounded-3xl border bg-card/90 p-6 shadow-sm backdrop-blur-sm sm:p-10">
        {done ? (
          <div className="space-y-4 text-center">
            <h2 className="text-4xl text-primary">{t.doneTitle}</h2>
            <p>{t.doneText}</p>
            <p className="font-serif text-2xl capitalize">{fmtFull(done.slot, lang, tz)}</p>
            <div className="rounded-xl bg-lavender-soft p-4 text-sm">
              <p className="mb-1">{t.rescheduleHint}</p>
              <a href={link} className="break-all font-medium text-primary underline">{link}</a>
              <p className="mt-2 text-muted-foreground">{t.noCancel}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-8 text-center">
              <h2 className="text-4xl">{t.heroTitle}</h2>
              <p className="mx-auto mt-3 max-w-xl text-muted-foreground">{t.heroText}</p>
              <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-sm text-secondary-foreground">
                <Sparkles className="h-4 w-4" /> {t.firstFree}
              </span>
            </div>
            <form onSubmit={submit} className="space-y-10">
              <div>
                <h3 className="text-2xl">{t.chooseTime}</h3>
                <p className="mb-4 text-sm text-muted-foreground">{t.timesShown} ({tz}) · {t.notice}</p>
                {slots.isLoading ? <p className="text-muted-foreground">…</p> : (
                  <SlotPicker slots={slots.data ?? []} selected={selected} onSelect={setSelected}
                    lang={lang} tz={tz} takenLabel={t.taken} emptyLabel={t.noSlots} />
                )}
              </div>
              <div className="space-y-5">
                <h3 className="text-2xl">{t.yourDetails}</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="name">{t.name}</Label>
                    <Input id="name" required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                  <div className="space-y-1.5"><Label htmlFor="email">{t.email}</Label>
                    <Input id="email" type="email" required maxLength={255} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                  <div className="space-y-1.5"><Label htmlFor="phone">{t.phone}</Label>
                    <Input id="phone" type="tel" required minLength={5} maxLength={30} pattern="[+0-9 ()\-]+" placeholder="+34 600 000 000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                </div>
                <div className="grid gap-6 sm:grid-cols-2">
                  <Choice label={t.callType} value={form.callType} onChange={(v) => setForm({ ...form, callType: v })}
                    options={[["video", t.video], ["audio", t.audio]]} />
                  <Choice label={t.platform} value={form.platform} onChange={(v) => setForm({ ...form, platform: v })}
                    options={[["google_meet", t.google_meet], ["whatsapp", t.whatsapp]]} />
                </div>
                <div className="space-y-1.5"><Label htmlFor="note">{t.note}</Label>
                  <Textarea id="note" maxLength={500} rows={4} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                  <p className="text-right text-xs text-muted-foreground">{form.note.length}/500</p></div>
                <label className="flex items-start gap-3 text-sm">
                  <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
                  <span>{t.consent}</span>
                </label>
                <Button type="submit" size="lg" className="w-full" disabled={!consent || m.isPending}>
                  {m.isPending ? t.booking : t.book}
                </Button>
              </div>
            </form>
          </>
        )}
      </section>
    </main>
  );
}

function Choice({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <RadioGroup value={value} onValueChange={onChange} className="flex flex-wrap gap-4">
        {options.map(([v, l]) => (
          <label key={v} className="flex items-center gap-2 text-sm"><RadioGroupItem value={v} /> {l}</label>
        ))}
      </RadioGroup>
    </div>
  );
}
