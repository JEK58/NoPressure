import { useState } from "react";
import { BiCheck } from "react-icons/bi";
import { BsCheck2Circle } from "react-icons/bs";
interface Props {
  url: string;
  showDivider?: boolean;
}

const WidgetURL = ({ url, showDivider = true }: Props) => {
  const [feedback, setFeedback] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(url).catch((error) => {
      console.error("Failed to copy: ", error);
    });
    setFeedback(true);
    setTimeout(() => setFeedback(false), 2000);
  };

  return (
    <>
      {showDivider && (
        <div className="divider mt-7 px-1 before:bg-base-300 after:bg-base-300">
          <BiCheck className="text-5xl text-secondary" />
        </div>
      )}

      <h3 className="mt-3 text-lg font-semibold">Widget URL</h3>

      <div className="mt-2 flex items-center">
        <input
          id="urlInput"
          type="text"
          value={url}
          className="mr-2 w-full rounded-lg border border-gray-300 bg-white p-2 text-black focus:outline-none focus:ring-2 focus:ring-secondary"
          readOnly
        />
        <button
          onClick={copyToClipboard}
          className="focus:ring-[hsl(342,100%,30%) ] flex h-10 w-20 items-center justify-center rounded-lg bg-[hsl(342,100%,70%)] px-4 py-2 text-white hover:bg-[hsl(342,100%,50%)] focus:outline-none focus:ring-2 focus:ring-secondary"
        >
          {feedback ? <BsCheck2Circle className="text-xl" /> : "Copy"}
        </button>
      </div>
    </>
  );
};

export default WidgetURL;
