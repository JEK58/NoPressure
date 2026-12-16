import { useEffect, useState } from "react";

interface Props {
  data?: {
    position?: string | number;
    score?: string | number;
    leadingPoints?: string | number;
    percentage?: string | number;
  };
  isFetching?: boolean;
  dataUpdatedAt?: number;
}

const Widget = (props: Props) => {
  const [stale, setStale] = useState(false);

  const h1Class = `mb-0 text-7xl font-bold ${stale ? "text-red-700" : ""}`;
  const h2Class = `text-2xl font-semibold ${stale ? "text-red-700" : "text-gray-700"}`;

  useEffect(() => {
    // Check if data is older than 3 minutes
    const STALE_TIME = 1000 * 60 * 3;
    const staleData = () => {
      if (!props.dataUpdatedAt) return;
      if (props.dataUpdatedAt + STALE_TIME <= Date.now()) return setStale(true);

      setStale(false);
    };

    const intervalId = setInterval(staleData, 1000 * 10);

    return () => {
      clearInterval(intervalId);
    };
  }, [props.dataUpdatedAt]);

  return (
    <div className="flex h-screen flex-col items-center justify-center">
      {!props.data?.position && (
        <span className="relative flex h-3 w-3">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75"></span>
          <span className="relative inline-flex h-3 w-3 rounded-full bg-sky-500"></span>
        </span>
      )}
      <h1 className={h1Class}>{props.data?.position}</h1>
      {props.data?.score && <h2 className={h2Class}>{props.data?.score}</h2>}
      {props.data?.leadingPoints && (
        <h2 className={h2Class}>
          LO: {props.data?.percentage}% ({props.data?.leadingPoints})
        </h2>
      )}
    </div>
  );
};

export default Widget;
