import { getBrand } from "@/lib/db";
import { saveBrandAction } from "../actions";
import { PageHeader } from "../page-header";

const FIELDS = [
  { name: "name", label: "Your name", placeholder: "Jordan Lee", rows: 0 },
  { name: "role", label: "Role", placeholder: "Founder & CEO", rows: 0 },
  { name: "company", label: "Company", placeholder: "Acme Analytics", rows: 0 },
  { name: "audience", label: "Who you write for", placeholder: "Heads of data at Series A-C SaaS companies", rows: 2 },
  { name: "goals", label: "What your content should achieve", placeholder: "Inbound demo requests; be known as the person who explains data contracts plainly", rows: 2 },
  { name: "tone", label: "Voice and tone", placeholder: "Direct, dry humour, short sentences, no corporate jargon", rows: 2 },
  { name: "topics", label: "Core topics", placeholder: "Data quality, hiring data teams, founder lessons", rows: 2 },
  { name: "avoid", label: "Never say / avoid", placeholder: "Hustle culture, emojis, 'thought leader'", rows: 2 },
] as const;

export default async function BrandPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const brand = getBrand();
  const { saved } = await searchParams;
  return (
    <>
      <PageHeader
        title="Brand voice"
        description="Every interview and draft uses this profile. The writing samples matter most: paste two or three posts you wrote yourself and liked."
      />
      {saved && <p className="mb-4 rounded-lg bg-accent-soft px-4 py-2 text-sm text-accent">Saved.</p>}
      <form action={saveBrandAction} className="card space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          {FIELDS.filter((f) => f.rows === 0).map((f) => (
            <div key={f.name}>
              <label className="label" htmlFor={f.name}>{f.label}</label>
              <input id={f.name} name={f.name} className="input" defaultValue={brand[f.name]} placeholder={f.placeholder} />
            </div>
          ))}
        </div>
        {FIELDS.filter((f) => f.rows > 0).map((f) => (
          <div key={f.name}>
            <label className="label" htmlFor={f.name}>{f.label}</label>
            <textarea id={f.name} name={f.name} rows={f.rows} className="input" defaultValue={brand[f.name]} placeholder={f.placeholder} />
          </div>
        ))}
        <div>
          <label className="label" htmlFor="samples">Writing samples</label>
          <textarea
            id="samples"
            name="samples"
            rows={10}
            className="input font-mono"
            defaultValue={brand.samples}
            placeholder="Paste posts you wrote yourself. Separate them with a blank line."
          />
          <p className="hint mt-1">Used only to match your style. Their content is never reused.</p>
        </div>
        <button className="btn" type="submit">Save profile</button>
      </form>
    </>
  );
}
