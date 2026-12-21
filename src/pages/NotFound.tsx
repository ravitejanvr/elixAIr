import { Link } from "react-router-dom";
import { ArrowRight, Compass } from "lucide-react";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";

const NotFound = () => (
  <div className="page-hero flex min-h-[70vh] items-center justify-center px-4 py-28">
    <SEO title="Page Not Found — DATAelixAIr™ by elixAIr" description="The page you are looking for does not exist or may have moved." noindex />
    <div className="modern-card w-full max-w-lg p-10 text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Compass className="h-7 w-7" /></div>
      <p className="eyebrow justify-center">404</p>
      <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-foreground">Page not found</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">The page you are looking for does not exist or may have moved.</p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button asChild><Link to="/">Return to home <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
        <Button variant="outline" asChild><Link to="/contact">Contact us</Link></Button>
      </div>
    </div>
  </div>
);
export default NotFound;
