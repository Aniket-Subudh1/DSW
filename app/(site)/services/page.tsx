import { DISPLAY, Divider, PageHero, PillLink, Section } from "@/app/components/site/ui";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Work with us: selected client projects",
  description:
    "DevSomeware’s own products come first. Alongside them we take on selected client projects: new products, custom software and ongoing engineering.",
  path: "/services",
});

const WORK = [
  [
    "New products",
    "A first version of a product, from design to launch, built so it can grow after we hand it over.",
  ],
  [
    "Custom software",
    "Internal tools and business software, shaped around how a team already works.",
  ],
  ["Ongoing engineering", "Care and new features for something we built."],
] as const;

const STEPS = [
  [
    "A conversation",
    "You tell us what you need. We say plainly whether we are the right team for it.",
  ],
  ["A written scope and price", "Agreed on paper before any work starts."],
  [
    "Build, with regular demos",
    "You see working software as it takes shape, not a report about it.",
  ],
  ["Handover", "Code, designs and documentation, as the project agreement sets out."],
] as const;

export default function Services() {
  return (
    <>
      <PageHero
        eyebrow="Work with us"
        title="Client work"
        lead="Our own products come first. Alongside them we take on selected projects for other companies, the way we built Saveful’s apps and Artistic’s platform."
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <PillLink href="/contact" solid>
            Tell us about your project
          </PillLink>
          <PillLink href="/partners">What we have built</PillLink>
        </div>
      </PageHero>

      <Section name="work" eyebrow="What we take on">
        <ul className="grid gap-6 md:grid-cols-3">
          {WORK.map(([title, text]) => (
            <li key={title} data-reveal className="rounded-2xl border border-white/8 p-7">
              <h2 className="text-xl font-black text-white" style={DISPLAY}>
                {title}
              </h2>
              <p className="mt-3 leading-relaxed text-white/55">{text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Divider />

      <Section name="process" eyebrow="How it goes" title="Four steps, no surprises.">
        <ol className="grid gap-6 md:grid-cols-2">
          {STEPS.map(([title, text], i) => (
            <li key={title} data-reveal className="rounded-2xl border border-white/8 p-7">
              <p className="text-sm text-white/35" style={DISPLAY}>
                0{i + 1}
              </p>
              <h3 className="mt-4 text-xl font-black text-white" style={DISPLAY}>
                {title}
              </h3>
              <p className="mt-3 leading-relaxed text-white/55">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12">
          <PillLink href="/contact" solid>
            Start a conversation
          </PillLink>
        </div>
      </Section>
    </>
  );
}
