import { BadgeCheck, Package } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RatingStars } from "@/components/ui/rating-stars";
import { SellerAvatar } from "@/components/ui/seller-avatar";
import type { SellerReview } from "@/lib/types";
import { formatAge, formatDate, reviewsLabel } from "@/lib/utils";

export interface ReviewCardProps {
  review: SellerReview;
}

export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <Card className="flex h-full flex-col p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <SellerAvatar name={review.authorName} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="truncate text-[0.84rem] font-semibold">{review.authorName}</p>
            <time className="text-[0.66rem] text-muted" dateTime={review.publishedAt}>
              {formatDate(review.publishedAt)}
            </time>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <RatingStars rating={review.rating} />
            <span className="text-[0.68rem] font-medium tabular-nums text-muted">
              {review.rating.toFixed(1).replace(".", ",")}
            </span>
            {review.dealVerified ? (
              <Badge tone="success" size="sm" icon={<BadgeCheck />}>
                Сделка
              </Badge>
            ) : null}
          </div>
        </div>
      </div>

      <p className="mt-3 whitespace-pre-line break-words text-[0.82rem] leading-relaxed text-foreground/80">
        {review.text}
      </p>

      <div className="mt-auto pt-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.65rem] text-muted">
          {review.authorReviewsCount !== undefined ? (
            <span>У автора: {reviewsLabel(review.authorReviewsCount)}</span>
          ) : null}
          {review.authorAccountAgeDays !== undefined ? (
            <span>Аккаунт: {formatAge(review.authorAccountAgeDays)}</span>
          ) : null}
        </div>
        {review.productTitle ? (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted/50 px-2.5 py-1 text-[0.65rem] text-muted">
            <Package className="h-3 w-3" aria-hidden="true" />
            {review.productTitle}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
