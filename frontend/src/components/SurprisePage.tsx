import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { wishesApi, extractApiError } from "../api/client";
import type { PublicWishData } from "../types";
import { SurpriseExperience } from "./templates/SurpriseExperience";

export const SurprisePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [wish, setWish] = useState<PublicWishData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setError("Missing surprise link.");
      setLoading(false);
      return;
    }
    setLoading(true);
    wishesApi
      .getPublic(slug)
      .then((data) => setWish(data))
      .catch((err) => setError(extractApiError(err)))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-slate-300 gap-3">
        <Sparkles className="h-8 w-8 animate-spin text-pink-400" />
        <p className="text-sm">Unwrapping your birthday surprise...</p>
      </div>
    );
  }

  if (error || !wish) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-center">
        <div className="glass-panel max-w-md rounded-3xl p-8">
          <h1 className="font-display text-2xl font-bold text-white">Surprise Not Found</h1>
          <p className="mt-2 text-sm text-slate-400">
            {error || "This birthday surprise link may have expired or does not exist."}
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Go to Wish Master
          </Link>
        </div>
      </div>
    );
  }

  return <SurpriseExperience wish={wish} />;
};
