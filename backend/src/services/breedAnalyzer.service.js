export class BreedAnalyzerNotConfiguredError extends Error {
  constructor() {
    super("AI breed analysis is not configured yet.");
    this.name = "BreedAnalyzerNotConfiguredError";
    this.code = "BREED_ANALYZER_NOT_CONFIGURED";
  }
}

export const analyzeBreedImage = async () => {
  throw new BreedAnalyzerNotConfiguredError();
};
