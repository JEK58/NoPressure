import Widget from "@/components/Widget";
import { api } from "@/utils/api";
import { useRouter } from "next/router";

export function Position() {
  const router = useRouter();
  const data = router.query.data;

  const [groupId, pilotId] = Array.isArray(data) ? data : [];

  const position = api.flyevent.position.useQuery(
    { groupId: groupId ?? "99999", pilotId: pilotId ?? "99999" },
    {
      refetchInterval: 1000 * 60, // 1 minute
      enabled: !!(groupId && pilotId),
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
