export type UniverseId = 'rithi' | 'krithi';

export type AppStage = 'opening' | 'universe' | 'level07';

export type QualityTier = 'high' | 'balanced';

export interface PhotoItem {
  id: string;
  name: string;
  dataUrl: string; // HTTPS Cloudinary URL or local data URL
  width: number;
  height: number;
  aspectRatio: number;
  caption: string;
  isPlaceholder?: boolean;
}

export interface ArtifactNote {
  id: string;
  title: string;
  subtitle: string;
  message: string;
}

export interface UniverseContent {
  // Step 1 — Level 01 Opening Arrival
  heroPhoto: PhotoItem | null;
  openingHeadline: string;
  openingSubtext: string;

  // Step 2 — Level 02 Memories / Memory Garden
  level02Title: string;
  level02Message: string;
  memoryPhotos: PhotoItem[];

  // Step 3 — Level 03 Five Interactive Keepsakes
  artifacts: ArtifactNote[];

  // Step 4 — Level 04 Memory Palace / Secret Library
  palaceOrLibrarySecret: string;
  palacePhoto: PhotoItem | null;

  // Step 5 — Level 05 Secret Treasure / Hidden Chamber
  treasureOrHiddenLetter: string;
  treasurePhoto: PhotoItem | null;

  // Step 6 — Level 06 Grand Celebration
  celebrationHeadline: string;
  celebrationSubtext: string;
  cakePlaque: string;

  // Step 7 — Level 07 Gallery, Slideshow & Custom Song
  level07Photos: PhotoItem[];
  level07SongUrl: string;
  level07SongTitle: string;
  level07SongStartSec: number;
  level07SongEndSec: number;
  level07ClosingLine1: string;
  level07ClosingLine2: string;
  level07ClosingSignoff: string;
}

export interface LevelDescriptor {
  level: number;
  code: string;
  title: string;
  subtitle: string;
}
