/** Every way an import can be refused. Each has plain words under learn.import.error.<code>. */
export type ImportProblem =
  | 'not-supported'
  | 'pdf'
  | 'h5p'
  | 'scorm'
  | 'too-big'
  | 'library-full'
  | 'expands'
  | 'too-many'
  | 'unsafe-names'
  | 'damaged'
  | 'locked'
  | 'empty'
  | 'no-space'
  | 'old-browser'
  | 'cancelled';

export class ImportError extends Error {
  constructor(readonly code: ImportProblem, detail = '') {
    super(detail ? `${code}: ${detail}` : code);
    this.name = 'ImportError';
  }
}

const MB = 1024 * 1024;
export const LIMITS = {
  /** The file itself. */
  fileBytes: 60 * MB,
  entries: 5_000,
  /** One text file, unpacked. */
  textBytes: 5 * MB,
  /** All text read from one file, unpacked. */
  totalTextBytes: 25 * MB,
  pictureBytes: 8 * MB,
  totalPictureBytes: 50 * MB,
  picturePixels: 40_000_000,
  pages: 1_000,
  /** Real books shrink to a third or so. Hundreds of times smaller means a trap. */
  ratio: 200,
  ratioFrom: 1 * MB,
  /** Everything imported together. Larger could make "Export everything" fail. */
  libraryBytes: 150 * MB,
};
