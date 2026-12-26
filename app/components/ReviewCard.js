'use client';
import { Star, BadgeCheck, ThumbsUp, Clock, Stethoscope } from 'lucide-react';

export default function ReviewCard({ review, index = 0 }) {
  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star key={i} size={14} fill={i < rating ? '#FBBF24' : 'transparent'} color={i < rating ? '#FBBF24' : '#CBD5E1'} />
    ));
  };

  return (
    <div className="review-card glass-card animate-fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
      <div className="review-header">
        <div className="review-author">
          <div className="review-avatar">{review.patientName.charAt(0)}</div>
          <div>
            <div className="review-name-row">
              <span className="review-name">{review.patientName}</span>
              {review.verified && (
                <span className="verified-badge">
                  <BadgeCheck size={12} />
                  Verified Visit
                </span>
              )}
            </div>
            <span className="review-date">{review.date}</span>
          </div>
        </div>
        <div className="review-stars">{renderStars(review.rating)}</div>
      </div>

      <div className="review-meta-pills">
        <span className="review-pill">
          <Stethoscope size={12} />
          {review.condition}
        </span>
        <span className="review-pill">
          <Clock size={12} />
          Wait: {review.waitTime}
        </span>
        <span className="review-pill visit-type">{review.visitType}</span>
      </div>

      <p className="review-text">{review.review}</p>

      <div className="review-scores">
        <div className="review-score">
          <span className="score-label">Doctor Behavior</span>
          <div className="score-stars">{renderStars(review.doctorBehavior)}</div>
        </div>
        <div className="review-score">
          <span className="score-label">Treatment Outcome</span>
          <div className="score-stars">{renderStars(review.treatmentOutcome)}</div>
        </div>
      </div>

      <div className="review-footer">
        <button className="review-helpful" id={`helpful-${review.id}`}>
          <ThumbsUp size={14} />
          Helpful ({review.helpful})
        </button>
        {review.wouldRecommend && (
          <span className="recommend-badge">👍 Would recommend</span>
        )}
      </div>
    </div>
  );
}
