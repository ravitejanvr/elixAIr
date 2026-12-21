import { Link } from "react-router-dom";
import SEO from "@/components/SEO";

const NotFound = () => (
  <div className="flex min-h-[60vh] items-center justify-center px-4 py-24">
    <SEO
      title="Page Not Found — DATAelixAIr™ by elixAIr"
      description="The page you are looking for does not exist or may have moved."
      noindex
    />
    <div className="text-center">
      <h1 className="mb-4 text-4xl font-bold">404</h1>
      <p className="mb-2 text-xl text-muted-foreground">Page not found</p>
      <p className="mb-6 text-sm text-muted-foreground">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="flex items-center justify-center gap-4 text-sm">
        <Link to="/" className="text-primary underline hover:text-primary/90">
          Return to home
        </Link>
        <Link to="/contact" className="text-primary underline hover:text-primary/90">
          Contact us
        </Link>
      </div>
    </div>
  </div>
);

export default NotFound;
