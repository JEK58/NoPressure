import Widget from "@/components/Widget";
import { api } from "@/utils/api";
import { useRouter } from "next/router";

export function Position() {
  const router = useRouter();
  const data = router.query.data;
  console.log("🚀 ~ data:", data);

  const [pilotId] = Array.isArray(data) ? data : [];

  console.log("🚀 ~ pilotId:", pilotId);
  const position = api.compcheck.position.useQuery(
    { pilotId: pilotId ?? "99999" },
    {
      refetchInterval: 1000 * 60, // 1 minute
      enabled: !!pilotId,
    },
  );

  return (
    <>
      <Widget
        data={position.data}
        isFetching={position.isFetching}
        dataUpdatedAt={position.dataUpdatedAt}
      />
    </>
  );
}

export default Position;
