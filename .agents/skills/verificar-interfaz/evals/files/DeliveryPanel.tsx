import { CircleCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const deliveries = Array.from({ length: 30 }, (_, index) => ({
  id: `GD-${5500 + index}`,
  status: index % 3 === 0 ? "Recibida" : "Pendiente",
}));

export function DeliveryPanel() {
  return (
    <div className="flex h-dvh flex-col bg-fondo text-texto">
      <header className="flex items-center justify-between px-4 py-3">
        <h1 className="font-display text-lg font-bold">Despachos</h1>
        <Button size="icon">
          <RefreshCw />
        </Button>
      </header>
      <ul className="min-h-0 flex-1 overflow-y-auto px-4">
        {deliveries.map((delivery) => (
          <li key={delivery.id} className="flex items-center gap-2 border-b border-border py-3 text-sm">
            <CircleCheck aria-hidden className="size-4 text-estado-ok" />
            <span className="sr-only">Estado: </span>
            {delivery.id} · {delivery.status}
          </li>
        ))}
      </ul>
      <form className="flex gap-2 border-t border-border px-4 py-3">
        <Input placeholder="Buscar guía" />
        <Button type="submit">Buscar</Button>
      </form>
    </div>
  );
}
