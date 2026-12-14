"use client";

import { useState } from "react";
import Link from "next/link";
import { deleteTripReportAction } from "@/lib/contributions/actions";
import ConfirmDeleteDialog from "@/components/common/ConfirmDeleteDialog";
import type { UserTripReport } from "@/lib/data/trips";
import { activityLabel } from "@/lib/trips/activity";

interface MyTripReportListProps {
  trips: UserTripReport[];
  userId: string;
}

export default function MyTripReportList({ trips }: MyTripReportListProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<UserTripReport | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [localTrips, setLocalTrips] = useState(trips);

  const handleDeleteClick = (trip: UserTripReport) => {
    setSelectedTrip(trip);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedTrip) return;

    setDeleting(true);
    const result = await deleteTripReportAction(selectedTrip.id);

    if (!result.error) {
      // Remove from local state
      setLocalTrips((prev) => prev.filter((t) => t.id !== selectedTrip.id));
    }

    setDeleting(false);
    setDeleteDialogOpen(false);
    setSelectedTrip(null);
  };

  const handleCancelDelete = () => {
    setDeleteDialogOpen(false);
    setSelectedTrip(null);
  };

  if (localTrips.length === 0) {
    return (
      <div className="rounded-[28px] border border-[#C9D8C5] bg-white p-8 text-center">
        <p className="text-lg text-[#587155]">還沒有投稿</p>
        <p className="mt-2 text-sm text-[#9DB69A]">
          去上傳你的第一筆溯溪或溪降紀錄吧！
        </p>
        <Link
          href="/contribute"
          className="mt-4 inline-block rounded-full bg-[#162417] px-6 py-2 text-sm font-semibold text-[#F6F4EE] transition hover:bg-[#223522]"
        >
          上傳資料
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {localTrips.map((trip) => (
          <div
            key={trip.id}
            className="group relative rounded-[28px] border border-[#C9D8C5] bg-white p-5 shadow-[0_20px_60px_rgba(22,36,23,0.06)] transition hover:border-[#9DB69A]"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <Link
                  href={trip.canyon?.review_status === "pending" ? `/profile/routes/${trip.canyon_id}` : `/canyons/${trip.canyon?.slug}`}
                  className="text-lg font-semibold text-[#162417] hover:underline"
                >
                  {trip.canyon?.name ?? "未知溪谷"}
                </Link>
                {trip.canyon?.review_status === "pending" && (
                  <p className="mt-1 text-sm text-amber-700">待管理員確認 · 尚未公開</p>
                )}
                <p className="mt-1 text-sm text-[#587155]">
                  {trip.trip_date} · {activityLabel(trip.activity_type)}
                </p>
              </div>

              {trip.rating && (
                <div className="flex items-center gap-1">
                  <span className="text-sm text-[#F59E0B]">★</span>
                  <span className="text-sm font-medium text-[#1F331F]">
                    {trip.rating}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#587155]">
              {trip.distance_km && (
                <span>{trip.distance_km.toFixed(1)} km</span>
              )}
              {trip.duration_min && (
                <span>{trip.duration_min} 分鐘</span>
              )}
              {trip.raps_count !== null && (
                <span>{trip.raps_count} 次垂降</span>
              )}
              {trip.total_drop_m && (
                <span>落差 {trip.total_drop_m} m</span>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              <Link
                href={`/trip-reports/${trip.id}/edit`}
                className="rounded-full border border-[#9DB69A] px-3 py-1 text-xs font-medium text-[#1F331F] transition hover:bg-[#F6F4EE]"
              >
                編輯
              </Link>
              <button
                onClick={() => handleDeleteClick(trip)}
                className="rounded-full border border-[#D2A9A1] px-3 py-1 text-xs font-medium text-[#7A2E1F] transition hover:bg-[#FFF3F1]"
              >
                刪除
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDeleteDialog
        open={deleteDialogOpen}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        title="確認刪除"
        message={
          selectedTrip
            ? `確定要刪除「${selectedTrip.canyon?.name}」（${selectedTrip.trip_date}）嗎？此操作無法復原。`
            : "確定要刪除此投稿嗎？"
        }
        loading={deleting}
      />
    </>
  );
}
