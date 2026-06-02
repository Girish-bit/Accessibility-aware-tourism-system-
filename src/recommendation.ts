import { TouristPlace, Review, User, AccessibilityFeatures } from './types.js';

interface RecommendationInput {
  userId: string;
  accessibilityNeeds: string[]; // e.g. ['wheelchair_access']
  preferredLanguage: string; // e.g. 'English'
  budget: 'Low' | 'Medium' | 'High';
  travelCategory: string; // e.g. 'Heritage', 'All'
  ageGroup: 'Senior' | 'Adult' | 'Youth';
  userLat: number; // reference point for distance calculation
  userLng: number; // reference point for distance calculation
}

export interface RecommendationResult {
  place: TouristPlace;
  scores: {
    accessibilityScore: number;
    userRatingScore: number;
    popularityScore: number;
    distanceScore: number;
    contentBasedScore: number;
    collaborativeScore: number;
    finalScore: number;
  };
}

export function recommendTouristPlaces(
  input: RecommendationInput,
  places: TouristPlace[],
  reviews: Review[],
  users: User[]
): RecommendationResult[] {
  const {
    userId,
    accessibilityNeeds,
    preferredLanguage,
    budget,
    travelCategory,
    ageGroup,
    userLat,
    userLng,
  } = input;

  // 1. Calculate general stats across places
  // Look up review details per place
  const placeReviewStats = places.reduce((acc, place) => {
    const placeReviews = reviews.filter(r => r.place_id === place.id);
    const avgRating = placeReviews.length > 0 
      ? placeReviews.reduce((sum, r) => sum + r.rating, 0) / placeReviews.length
      : 3.5; // fallback default
    acc[place.id] = {
      reviewsCount: placeReviews.length,
      averageRating: avgRating,
      reviews: placeReviews
    };
    return acc;
  }, {} as Record<string, { reviewsCount: number; averageRating: number; reviews: Review[] }>);

  const maxReviews = Math.max(...Object.values(placeReviewStats).map(s => s.reviewsCount), 1);

  // Maximum distance for normalization
  const placeDistances = places.map(p => {
    const d = Math.sqrt(Math.pow(p.latitude - userLat, 2) + Math.pow(p.longitude - userLng, 2));
    return { id: p.id, d };
  });
  const maxDistance = Math.max(...placeDistances.map(pd => pd.d), 0.001);

  // 2. Collaborative Filtering: Find similar users
  const activeUserNeedsSet = new Set(accessibilityNeeds);
  const userSimilarities = users
    .filter(u => u.id !== userId)
    .map(u => {
      // Metric 1: Jaccard similarity of accessibility needs
      const otherNeeds = u.accessibility_needs || [];
      const intersection = otherNeeds.filter(n => activeUserNeedsSet.has(n)).length;
      const union = Array.from(new Set([...accessibilityNeeds, ...otherNeeds])).length;
      const accessSim = union > 0 ? intersection / union : 1.0;

      // Metric 2: Profile similarity (age, budget, lang)
      let profileSim = 0;
      if (u.age_group === ageGroup) profileSim += 0.4;
      if (u.budget === budget) profileSim += 0.4;
      if (u.preferred_language === preferredLanguage) profileSim += 0.2;

      const totalSim = accessSim * 0.6 + profileSim * 0.4;
      return { id: u.id, similarity: totalSim };
    });

  // Sort and pick top 15 most similar users
  userSimilarities.sort((a, b) => b.similarity - a.similarity);
  const similarUsersMap = new Map(userSimilarities.slice(0, 15).map(us => [us.id, us.similarity]));

  const recommendations = places.map(place => {
    const stats = placeReviewStats[place.id];
    
    // A. Accessibility Score (0 - 100)
    let accessibilityScore = place.accessibility_index; // default is overall accessibility index
    if (accessibilityNeeds && accessibilityNeeds.length > 0) {
      let satisfiedCount = 0;
      accessibilityNeeds.forEach((reqNeed) => {
        if (place.accessibility[reqNeed as keyof AccessibilityFeatures]) {
          satisfiedCount++;
        }
      });
      const matchesPercentage = (satisfiedCount / accessibilityNeeds.length) * 100;
      // Weighted index: 70% direct match percentage, 30% place's general Accessibility Index
      accessibilityScore = Math.round(matchesPercentage * 0.7 + place.accessibility_index * 0.3);
    }

    // B. User Rating Score (0 - 100)
    const userRatingScore = Math.round((stats.averageRating / 5) * 100);

    // C. Popularity Score (0 - 100)
    const popularityScore = Math.round((stats.reviewsCount / maxReviews) * 100);

    // D. Distance Score (0 - 100)
    const distData = placeDistances.find(pd => pd.id === place.id)!;
    const distanceScore = Math.round((1 - distData.d / maxDistance) * 100);

    // E. Content-Based Score (0 - 100)
    // Matches travel category interest (Category Match)
    let categoryMatch = 0;
    if (travelCategory === 'All' || !travelCategory) {
      categoryMatch = 100;
    } else if (place.category.toLowerCase() === travelCategory.toLowerCase()) {
      categoryMatch = 100;
    } else {
      categoryMatch = 20; // minor baseline relevance
    }
    // Preferred language match
    // Check what percentage of reviews of this place are written in user's preferred language
    const reviewsInUserLang = stats.reviews.filter(r => r.language === preferredLanguage).length;
    const langRatio = stats.reviews.length > 0 ? (reviewsInUserLang / stats.reviews.length) : 0.5;
    const langMatch = Math.round(langRatio * 100);

    const contentBasedScore = Math.round(categoryMatch * 0.7 + langMatch * 0.3);

    // F. Collaborative Filter Score (0 - 100)
    // Compute an estimated rating based on ratings given by similar users to this place
    let totalSimWeight = 0;
    let weightedRatingsSum = 0;

    stats.reviews.forEach((rev) => {
      if (similarUsersMap.has(rev.user_id)) {
        const simWeight = similarUsersMap.get(rev.user_id)!;
        totalSimWeight += simWeight;
        weightedRatingsSum += (rev.rating / 5 * 100) * simWeight;
      }
    });

    const collaborativeScore = totalSimWeight > 0 
      ? Math.round(weightedRatingsSum / totalSimWeight)
      : Math.round(place.accessibility_index * 0.5 + stats.averageRating / 5 * 50); // fallback based on overall quality

    // G. Calculate Final Score according to requested formula:
    // Recommendation Score = 0.4 Accessibility Score + 0.3 User Rating Score + 0.2 Popularity Score + 0.1 Distance Score
    const baseFormulaScore = (
      0.4 * accessibilityScore +
      0.3 * userRatingScore +
      0.2 * popularityScore +
      0.1 * distanceScore
    );

    // Dynamic Hybrid scoring adjustment:
    // Blend the raw core formula score with Content-Based interest alignment and Collaborative recommendation inputs
    const finalScore = Math.round(
      baseFormulaScore * 0.7 +
      contentBasedScore * 0.15 +
      collaborativeScore * 0.15
    );

    return {
      place,
      scores: {
        accessibilityScore,
        userRatingScore,
        popularityScore,
        distanceScore,
        contentBasedScore,
        collaborativeScore,
        finalScore
      }
    };
  });

  // Sort descend by finalScore
  recommendations.sort((a, b) => b.scores.finalScore - a.scores.finalScore);

  // Return Top 10 recommendations
  return recommendations.slice(0, 10);
}
