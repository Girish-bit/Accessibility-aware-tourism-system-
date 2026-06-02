export interface TouristPlace {
  id: string;
  name: string;
  city: string;
  state: string;
  country: string;
  description: string;
  category: string;
  latitude: number;
  longitude: number;
  image: string;
  accessibility: AccessibilityFeatures;
  accessibility_index: number; // 0-100
}

export interface AccessibilityFeatures {
  wheelchair_access: boolean;
  braille_support: boolean;
  audio_guide: boolean;
  sign_language_support: boolean;
  accessible_toilet: boolean;
  ramp_availability: boolean;
  parking_availability: boolean;
}

export interface Review {
  review_id: string;
  user_id: string;
  user_name: string;
  place_id: string;
  rating: number;
  review_text: string;
  language: string;
  date: string;
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  has_accessibility_feedback: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Tourist' | 'Admin';
  preferred_language: 'English' | 'Kannada' | 'Hindi' | 'Tamil' | 'Telugu';
  accessibility_needs: string[]; // ['wheelchair_access', 'braille_support', etc.]
  age_group?: string; // 'Senior', 'Adult', 'Youth'
  budget?: string; // 'Low', 'Medium', 'High'
}
