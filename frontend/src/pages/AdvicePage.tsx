import { useParams } from "react-router";
import { api } from "../api";
import { useLoad } from "../hooks";
import { AdviceCard } from "../components/AdviceCard";
import { Skeleton } from "../components/ui";
import { NotFoundPage } from "./NotFoundPage";

export function AdvicePage() {
  const id = Number(useParams().id);
  const advice = useLoad(() => api.byId(id), [id]);

  if (advice.error) return <NotFoundPage />;
  if (!advice.data) return <Skeleton className="h-80 rounded-3xl" />;
  return <AdviceCard advice={advice.data} label={`Совет №${advice.data.id}`} />;
}
