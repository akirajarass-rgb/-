"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { t } from "@/i18n";
import { resetDemoData } from "@/lib/store/store";

/** Кнопка «Сбросить демо-данные» с подтверждением */
export function ResetDemoCard() {
  const [open, setOpen] = useState(false);
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="font-medium">Демо-данные</div>
        <div className="text-sm text-muted">Вернуть расписание, клиентов и оплаты к исходным</div>
      </div>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <RotateCcw size={16} strokeWidth={1.5} aria-hidden />
        Сбросить
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Сбросить демо-данные?">
        <p className="text-sm text-muted">
          Все записи, оплаты и изменения, сделанные в этом браузере, будут удалены. Действие нельзя отменить.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t.actions.back}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              resetDemoData();
              setOpen(false);
              toast("Демо-данные восстановлены");
            }}
          >
            Сбросить
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}
