export type UniverseId = 'rithi' | 'krithi';

export type AppStage = 'opening' | 'photo-studio' | 'universe' | 'level07';

export type QualityTier = 'high' | 'balanced';

export interface PhotoItem {
  id: string;
  name: string;
  dataUrl: string;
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
  openingHeadline: string;
  openingSubtext: string;
  artifacts: ArtifactNote[];
  palaceOrLibrarySecret: string;
  treasureOrHiddenLetter: string;
  celebrationHeadline: string;
  celebrationSubtext: string;
}

export interface LevelDescriptor {
  level: number;
  code: string;
  title: string;
  subtitle: string;
}
