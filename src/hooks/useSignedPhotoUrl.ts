import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const BUCKET = "student-photos";
const SIGNED_URL_EXPIRY = 3600; // 1 hour

/**
 * Extracts the storage path from a full public URL or returns the value as-is if already a path.
 */
function extractStoragePath(photoUrl: string): string {
  const marker = `/object/public/${BUCKET}/`;
  const idx = photoUrl.indexOf(marker);
  if (idx !== -1) {
    return decodeURIComponent(photoUrl.substring(idx + marker.length));
  }
  // Also handle signed URL pattern
  const signedMarker = `/object/sign/${BUCKET}/`;
  const sIdx = photoUrl.indexOf(signedMarker);
  if (sIdx !== -1) {
    const pathWithQuery = photoUrl.substring(sIdx + signedMarker.length);
    return decodeURIComponent(pathWithQuery.split("?")[0]);
  }
  // Assume it's already a path
  return photoUrl;
}

/**
 * Returns a signed URL for a student photo stored in the private bucket.
 * Returns undefined while loading or if no photoUrl is provided.
 */
export function useSignedPhotoUrl(photoUrl: string | null | undefined): string | undefined {
  const [signedUrl, setSignedUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!photoUrl) {
      setSignedUrl(undefined);
      return;
    }

    let cancelled = false;
    const path = extractStoragePath(photoUrl);

    supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, SIGNED_URL_EXPIRY)
      .then(({ data, error }) => {
        if (!cancelled && data?.signedUrl) {
          setSignedUrl(data.signedUrl);
        }
        if (error) {
          console.warn("Failed to create signed URL for student photo:", error.message);
        }
      });

    return () => { cancelled = true; };
  }, [photoUrl]);

  return signedUrl;
}

/**
 * Batch version: generates signed URLs for multiple photos at once.
 * Returns a map from original photoUrl → signedUrl.
 */
export function useSignedPhotoUrls(
  photoUrls: (string | null | undefined)[]
): Record<string, string> {
  const [urlMap, setUrlMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const validUrls = photoUrls.filter((u): u is string => !!u);
    if (validUrls.length === 0) {
      setUrlMap({});
      return;
    }

    let cancelled = false;

    const paths = validUrls.map((u) => extractStoragePath(u));

    supabase.storage
      .from(BUCKET)
      .createSignedUrls(paths, SIGNED_URL_EXPIRY)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.warn("Failed to create signed URLs:", error.message);
          return;
        }
        const map: Record<string, string> = {};
        data?.forEach((item, i) => {
          if (item.signedUrl) {
            map[validUrls[i]] = item.signedUrl;
          }
        });
        setUrlMap(map);
      });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(photoUrls)]);

  return urlMap;
}
