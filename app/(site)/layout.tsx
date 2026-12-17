import Footer from "@/app/components/Footer";
import Motion from "@/app/components/site/Motion";
import SiteHeader from "@/app/components/site/SiteHeader";

/**
 * Before first paint: marks that scripts run, so scroll reveals may start hidden (globals.css). If the
 * reveal script hasn't started within 3 s, everything shows.
 */
const BEFORE_PAINT = `(function(d){d.classList.add('js');setTimeout(function(){d.dataset.motion||d.classList.remove('js')},3000)})(document.documentElement)`;

/** The public site's shell: one header, one footer, the noise texture, and scroll reveals. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: BEFORE_PAINT }} />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[60] bg-repeat opacity-[0.04]"
        style={{ backgroundImage: "url('/assets/noise.png')", backgroundSize: "200px 200px" }}
      />
      <SiteHeader />
      <main className="min-h-screen w-full bg-black text-white">{children}</main>
      <div data-section="footer" style={{ display: "contents" }}>
        <Footer />
      </div>
      <Motion />
    </>
  );
}
