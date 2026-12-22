"use client";

import { useEffect } from "react";
import { Button, Empty } from "@/components/ui/primitives";

export default function PortalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Empty title="This tab didn't load" action={<Button onClick={retry}>Try again</Button>}>
      Nothing you saved is lost. If it keeps happening, open another tab and come back.
    </Empty>
  );
}
