import { api } from "@/utils/api";
import { useState } from "react";
import WidgetURL from "./WidgetURL";

const PwcSelect = () => {
  const [pilotNumber, setPilotNumber] = useState("");
  const current = api.pwc.current.useQuery(undefined, {
    refetchInterval: 60_000,
  });
  const { event, task } = current.data ?? {};

  return (
    <>
      <p className="mt-3 text-gray-200" aria-live="polite">
        {event && task ? (
          <a
            href={task.url}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            {event.name} · Task {task.number}
            {task.date && ` · ${task.date}`}
          </a>
        ) : current.isLoading ? (
          "Checking the latest PWC results…"
        ) : event ? (
          `${event.name} · Waiting for the first results`
        ) : (
          "PWC results are currently unavailable."
        )}
      </p>
      <label htmlFor="pwc-number" className="mt-3 block text-lg font-semibold">
        PWC pilot number
      </label>
      <input
        id="pwc-number"
        autoFocus
        type="text"
        inputMode="numeric"
        pattern="[0-9]+"
        className="input mt-2 h-12 w-full space-x-3 rounded-lg border border-gray-300 bg-white px-2 text-left text-slate-600 shadow-sm ring-1 ring-slate-900/10 hover:ring-slate-300 focus:outline-none focus:ring-2 focus:ring-secondary"
        onChange={(event) => setPilotNumber(event.target.value.trim())}
        placeholder="PWC Pilot Number"
      />
      {/^\d+$/.test(pilotNumber) && (
        <WidgetURL url={`${window.location.origin}/pwc/${pilotNumber}`} />
      )}
    </>
  );
};

export default PwcSelect;
