import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function PlatformDisabled({ feature }: { feature: string }) {
  return (
    <Card className="p-8 text-center">
      <h1 className="text-xl font-semibold">{feature} is not enabled</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This module is behind a feature flag. Ask your admin to enable it in the backend environment.
      </p>
      <Button asChild variant="outline" className="mt-6">
        <Link to="/admin">Back to Overview</Link>
      </Button>
    </Card>
  );
}
