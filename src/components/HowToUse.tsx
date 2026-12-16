const HowToUse = () => {
  return (
    <div className="mt-1 max-w-2xl rounded-xl bg-white/10 p-4 text-white">
      <h3 className="text-lg font-semibold">How to use</h3>

      <ul className="ml-4 mt-3 list-outside list-disc text-gray-200">
        <li>
          For PWC, enter your PWC pilot number. The same URL follows the latest
          competition and its most recent task with results.
        </li>
        <li>For Flymaster, select your group and pilot.</li>
        <li>
          Copy the generated URL and paste it into the &quot;website
          widget&quot; in XCTrack or Alfapilot.
        </li>
      </ul>
      <p className="mt-2 text-gray-200">
        The widget will refresh every minute in the background. No need to set a
        refresh rate in the widget options. If the position data is older than 3
        minutes (e.g. bad connection in the air) the digits turn red.
        <br />
        PWC shows your task rank and leading points. The percentage compares
        your leading points with the best in the task.
      </p>
      <h4 className="mt-3 text-lg font-semibold">Limitations</h4>

      <ul className="ml-4 mt-3 list-outside list-disc text-gray-200">
        <li>This is a beta. Feel free to report any issues or suggestions!</li>
        <li>
          PWC shows a question mark until the competition has results for your
          number in the selected task.
        </li>
        <li>Flymaster groups have a 4 minute delay.</li>
      </ul>
    </div>
  );
};

export default HowToUse;
