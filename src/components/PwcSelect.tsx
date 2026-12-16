import { api } from "@/utils/api";
import { useState } from "react";
import { BiCheck } from "react-icons/bi";
import WidgetURL from "./WidgetURL";

const PwcSelect = () => {
  const [pilotNumber, setPilotNumber] = useState("");
  const current = api.pwc.current.useQuery(undefined, {
    refetchInterval: 60_000,
  });
  const { event, task, pilots } = current.data ?? {};
  const validNumber = /^\d+$/.test(pilotNumber);
  const pilotName = validNumber ? pilots?.[Number(pilotNumber)] : undefined;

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
        aria-describedby="pwc-pilot"
        autoFocus
        type="text"
        inputMode="numeric"
        pattern="[0-9]+"
        className="input mt-2 h-12 w-full space-x-3 rounded-lg border border-gray-300 bg-white px-2 text-left text-slate-600 shadow-sm ring-1 ring-slate-900/10 hover:ring-slate-300 focus:outline-none focus:ring-2 focus:ring-secondary"
        onChange={(event) => setPilotNumber(event.target.value.trim())}
        placeholder="PWC Pilot Number"
      />
      <div id="pwc-pilot" role="status" className="mt-2 text-gray-200">
        {pilotNumber && !validNumber && "Enter digits only."}
        {pilotName && (
          <span className="flex items-center gap-1 font-semibold text-white">
            <BiCheck
              aria-hidden
              className="shrink-0 text-2xl text-emerald-300"
            />
            {pilotName}
          </span>
        )}
        {validNumber &&
          !pilotName &&
          (current.isLoading
            ? "Checking the pilot list…"
            : pilots
              ? "No pilot with this number in the current competition."
              : "Pilot list unavailable. Check your number before copying.")}
      </div>
      {validNumber && (
        <WidgetURL
          url={`${window.location.origin}/pwc/${pilotNumber}`}
          showDivider={false}
        />
      )}
    </>
  );
};

export default PwcSelect;
