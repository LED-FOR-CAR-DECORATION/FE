"use client";

import { fetchCharacterWithVersionsCached } from "@/features/designer/designer-characters-cache";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import PixelArtStudio from "@/features/designer/components/PixelArtStudio";
import { linkedCommissionId } from "@/features/designer/commission-link";
import { recordRecentCharacterAccess } from "@/features/designer/studio-draft";
import {
  getStoredMatrixSize,
  sortVersionsNewestFirst,
  type MatrixSize,
} from "@/features/designer/context/DesignerCharactersContext";
import {
  formatDesignerApiError,
  isVersionActivelyListed,
  type DesignerCharacterItem,
} from "@/lib/api/designerCharacters";
import { ROUTES, designerCommissionPath } from "@/config/routes";

export default function DesignerCharacterStudioPage() {
  const params = useParams<{ characterId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const characterId = Number(params?.characterId);
  const requestedVersionIdParam = Number(searchParams?.get("versionId"));
  const requestedVersionId =
    Number.isFinite(requestedVersionIdParam) && requestedVersionIdParam > 0
      ? requestedVersionIdParam
      : null;
  const requestedNewVersion = searchParams?.get("newVersion") === "1";

  const [character, setCharacter] = useState<DesignerCharacterItem | null>(null);
  const [latestArtworkUrl, setLatestArtworkUrl] = useState<string | null>(null);
  const [fallbackArtworkUrl, setFallbackArtworkUrl] = useState<string | null>(null);
  const [currentVersionId, setCurrentVersionId] = useState<number | null>(null);
  const [currentVersionNumber, setCurrentVersionNumber] = useState<number | null>(null);
  const [currentVersionListedOnStore, setCurrentVersionListedOnStore] = useState<boolean>(false);
  const [isSelectedLatestVersion, setIsSelectedLatestVersion] = useState<boolean>(true);
  const [nextVersionNumber, setNextVersionNumber] = useState<number>(1);
  const [lockedMatrixSize, setLockedMatrixSize] = useState<MatrixSize>("32x32");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!Number.isFinite(characterId) || characterId <= 0) {
      setError("Mã Character không hợp lệ.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setLockedMatrixSize(getStoredMatrixSize(characterId));

    // API #12: 1 request (BE cũ: danh sách dùng chung cache + versions).
    fetchCharacterWithVersionsCached(characterId)
      .then(({ character: found, versions: rawVersions }) => {
        if (cancelled) return;
        if (!found) {
          setError("Không tìm thấy Character này trong danh sách của bạn.");
          return;
        }
        setCharacter(found);
        recordRecentCharacterAccess(found.characterId);

        const sorted = sortVersionsNewestFirst(rawVersions);
        if (sorted.length > 0) {
          const newest = sorted[0];
          const target =
            (requestedVersionId
              ? sorted.find((v) => v.versionId === requestedVersionId)
              : undefined) ?? newest;
          const isLatest = target.versionId === newest.versionId;

          const versionCached =
            typeof window !== "undefined"
              ? window.localStorage.getItem(`character_version_artwork_${target.versionId}`)
              : null;
          const charCached =
            isLatest && typeof window !== "undefined"
              ? window.localStorage.getItem(`character_artwork_${characterId}`)
              : null;
          const localFallback = versionCached || charCached || null;

          setLatestArtworkUrl(target.previewGifUrl || localFallback);
          setFallbackArtworkUrl(localFallback);
          setCurrentVersionId(target.versionId);
          setCurrentVersionNumber(target.versionNumber);
          setCurrentVersionListedOnStore(isVersionActivelyListed(target));
          setIsSelectedLatestVersion(isLatest);
          setNextVersionNumber(newest.versionNumber + 1);
        } else {
          // Empty Character (0 versions) -> blank canvas
          setLatestArtworkUrl(null);
          setFallbackArtworkUrl(null);
          setCurrentVersionId(null);
          setCurrentVersionNumber(null);
          setCurrentVersionListedOnStore(false);
          setIsSelectedLatestVersion(true);
          setNextVersionNumber(1);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(formatDesignerApiError(err, "Không thể tải dữ liệu Studio cho nhân vật này."));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [characterId, requestedVersionId]);

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 text-sm font-semibold text-studio-ink">
        <Loader2 size={24} className="animate-spin text-studio-link" />
        <span>Đang chuẩn bị Pixel Art Studio &amp; nạp phiên bản mới nhất...</span>
      </div>
    );
  }

  if (error || !character) {
    return (
      <div className="mx-auto mt-10 max-w-xl rounded-[4px] border border-red-200 bg-red-50 p-8 text-center">
        <p className="text-base font-bold text-red-700">{error || "Không tìm thấy nhân vật."}</p>
        <Link
          href={ROUTES.designer.characters}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-studio-accent px-4 py-2 text-sm font-bold text-white"
        >
          <ArrowLeft size={15} /> Quay lại Nhân vật cửa hàng
        </Link>
      </div>
    );
  }

  const commissionId = character.commissionId ?? linkedCommissionId(character.description) ?? undefined;
  const isCommissionCharacter = (character.characterType ?? "STORE") === "COMMISSION" || Boolean(commissionId);
  const backHref = commissionId ? designerCommissionPath(commissionId) : ROUTES.designer.characters;
  const isCreateNewVersionMode = Boolean(
    currentVersionId && (requestedNewVersion || !isSelectedLatestVersion),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PixelArtStudio
        key={`${character.characterId}-${lockedMatrixSize}-${currentVersionId ?? 0}-${isCreateNewVersionMode ? "new" : "edit"}`}
        characterId={character.characterId}
        initialCharacterName={character.characterName}
        initialDescription={character.description ?? ""}
        initialArtworkUrl={latestArtworkUrl}
        fallbackArtworkUrl={fallbackArtworkUrl}
        currentVersionId={currentVersionId}
        currentVersionNumber={currentVersionNumber}
        currentVersionListedOnStore={currentVersionListedOnStore}
        createNewVersionMode={isCreateNewVersionMode}
        targetVersionNumber={nextVersionNumber}
        lockedMatrixSize={lockedMatrixSize}
        characterType={character.characterType ?? (commissionId ? "COMMISSION" : "STORE")}
        commissionId={commissionId}
        hideStoreActions={isCommissionCharacter}
        onSaveVersion={() => {
          if (commissionId) {
            router.push(backHref);
          } else {
            router.push(
              `${ROUTES.designer.characters}?saved=1&name=${encodeURIComponent(character.characterName)}`,
            );
          }
        }}
        backHref={backHref}
        backLabel={commissionId ? `Về yêu cầu #${commissionId}` : "Về nhân vật cửa hàng"}
      />
    </div>
  );
}
